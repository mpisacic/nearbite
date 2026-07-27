import { Prisma } from "@prisma/client";
import { CreateFavoriteRequest, FavoriteRestaurant } from "@nearbite/shared";
import { PrismaClient } from "@prisma/client";
import { validateCreateFavoriteBody } from "./validators";
import { ServiceResult, serviceError } from "../../types/result";
import { logger } from "../../logger";

export class FavoritesRepository {
  private prismaClient = new PrismaClient();

  /**
   * Inspects a caught Prisma error and maps it to a user-facing ServiceResult.
   * Falls back to the caller-provided defaultValue when the error type is
   * unrecognised.
   */
  private handlePrismaError(
    err: unknown,
    context: Record<string, string>,
  ): ServiceResult<never> {
    // ── Known engine errors (query failed with a recognised code) ──────────
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      switch (err.code) {
        case "P2002":
          logger.warn("Unique constraint violation", {
            ...context,
            code: err.code,
          });
          return serviceError(
            409,
            "This restaurant is already in your favorites",
          );

        case "P2025":
          logger.warn("Record not found", { ...context, code: err.code });
          return serviceError(404, "Favorite not found");

        case "P2003":
          logger.warn("Foreign key constraint failed", {
            ...context,
            code: err.code,
          });
          return serviceError(400, "Referenced record does not exist");

        case "P2000":
          logger.warn("Input value too long", { ...context, code: err.code });
          return serviceError(
            400,
            "One or more fields exceed the maximum length",
          );

        case "P2012":
          logger.warn("Missing required value", { ...context, code: err.code });
          return serviceError(400, "A required field is missing");

        case "P2014":
          logger.warn("Required relation violation", {
            ...context,
            code: err.code,
          });
          return serviceError(
            400,
            "Operation would break a required relationship",
          );

        default:
          logger.error("Unhandled Prisma known error", {
            ...context,
            code: err.code,
            message: err.message,
          });
          return serviceError(500, "Database operation failed");
      }
    }

    // ── Validation errors (bad input caught before the query runs) ─────────
    if (err instanceof Prisma.PrismaClientValidationError) {
      logger.warn("Prisma validation error", {
        ...context,
        message: err.message,
      });
      return serviceError(400, "Invalid database query");
    }

    // ── Initialization errors (can't connect, bad schema, …) ───────────────
    if (err instanceof Prisma.PrismaClientInitializationError) {
      logger.error("Prisma initialization error", {
        ...context,
        message: err.message,
      });
      return serviceError(503, "Database unavailable");
    }

    // ── Unknown engine error ────────────────────────────────────────────────
    if (err instanceof Prisma.PrismaClientUnknownRequestError) {
      logger.error("Prisma unknown request error", {
        ...context,
        message: err.message,
      });
      return serviceError(500, "Database operation failed");
    }

    // ── Rust engine panic (very rare) ────────────────────────────────────────
    if (err instanceof Prisma.PrismaClientRustPanicError) {
      logger.error("Prisma engine panic", { ...context, message: err.message });
      return serviceError(500, "Internal database error");
    }

    // ── Everything else (network errors, unexpected throwables) ─────────────
    const message = err instanceof Error ? err.message : "Unexpected error";
    logger.error("Unexpected error in FavoritesRepository", {
      ...context,
      error: message,
    });

    return serviceError(500, "Internal server error");
  }

  public async getUserFavorites(
    userId: string,
  ): Promise<ServiceResult<FavoriteRestaurant[]>> {
    try {
      const favorites = await this.prismaClient.favorite.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });

      const data: FavoriteRestaurant[] = favorites.map((f) => ({
        id: f.id,
        userId: f.userId,
        restaurantId: f.restaurantId,
        name: f.name,
        comment: f.comment,
        createdAt: f.createdAt.toISOString(),
      }));

      return { success: true, data };
    } catch (err) {
      return this.handlePrismaError(err, {
        operation: "getUserFavorites",
        userId,
      });
    }
  }

  public async createFavorite(
    data: CreateFavoriteRequest & { userId: string },
  ): Promise<ServiceResult<FavoriteRestaurant>> {
    try {
      const validationResult = validateCreateFavoriteBody(data);

      if (validationResult.validationErrors.length > 0) {
        logger.warn("Favorite validation failed", {
          errors: validationResult.validationErrors,
        });
        return serviceError(
          400,
          validationResult.validationErrors.map((e) => e.message).join(", "),
        );
      }

      const existing = await this.prismaClient.favorite.findUnique({
        where: {
          userId_restaurantId: {
            userId: data.userId,
            restaurantId: data.restaurantId,
          },
        },
      });

      if (existing) {
        logger.warn("Duplicate favorite", {
          userId: data.userId,
          restaurantId: data.restaurantId,
        });
        return serviceError(409, "Restaurant already in favorites");
      }

      const favorite = await this.prismaClient.favorite.create({
        data: data,
      });

      const response: FavoriteRestaurant = {
        id: favorite.id,
        userId: favorite.userId,
        restaurantId: favorite.restaurantId,
        name: favorite.name,
        comment: favorite.comment,
        createdAt: favorite.createdAt.toISOString(),
      };

      return { success: true, data: response };
    } catch (err) {
      return this.handlePrismaError(err, {
        operation: "createFavorite",
        userId: data.userId,
        restaurantId: data.restaurantId,
      });
    }
  }

  public async deleteFavorite(
    favoriteId: string,
    userId: string,
  ): Promise<ServiceResult<void>> {
    try {
      const favorite = await this.prismaClient.favorite.findUnique({
        where: { id: favoriteId },
      });

      if (!favorite) {
        logger.warn("Favorite not found for delete", { favoriteId, userId });
        return serviceError(404, "Favorite not found");
      }

      if (favorite.userId !== userId) {
        logger.warn("Forbidden favorite delete", {
          favoriteId,
          userId,
          ownerId: favorite.userId,
        });
        return serviceError(403, "Cannot delete another user's favorite");
      }

      await this.prismaClient.favorite.delete({ where: { id: favoriteId } });

      return { success: true, data: undefined };
    } catch (err) {
      return this.handlePrismaError(err, {
        operation: "deleteFavorite",
        favoriteId,
        userId,
      });
    }
  }
}
