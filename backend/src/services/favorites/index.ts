import { FavoriteRestaurant } from "@nearbite/shared";
import { FavoritesRepository, NewFavorite } from "../../repositories/favorites";
import { RepositoryError, RepositoryErrorKind } from "../../repositories/errors";
import { ServiceResult, serviceError } from "../../types/result";
import { logger } from "../../logger";

/** Persistence failure kinds → client-facing status codes. */
const STATUS_BY_KIND: Record<RepositoryErrorKind, number> = {
  conflict: 409,
  not_found: 404,
  invalid_reference: 400,
  invalid_input: 400,
  unavailable: 503,
  unknown: 500,
};

const MESSAGE_BY_KIND: Record<RepositoryErrorKind, string> = {
  conflict: "This restaurant is already in your favorites",
  not_found: "Favorite not found",
  invalid_reference: "Referenced record does not exist",
  invalid_input: "One or more fields are invalid",
  unavailable: "Database unavailable",
  unknown: "Internal server error",
};

function toServiceError(err: unknown, context: Record<string, string>): ServiceResult<never> {
  if (err instanceof RepositoryError) {
    const status = STATUS_BY_KIND[err.kind];
    const meta = { ...context, kind: err.kind, error: err.message };

    if (status >= 500) {
      logger.error("Favorites persistence error", meta);
    } else {
      logger.warn("Favorites persistence error", meta);
    }

    return serviceError(status, MESSAGE_BY_KIND[err.kind]);
  }

  logger.error("Unexpected error in FavoritesService", {
    ...context,
    error: err instanceof Error ? err.message : String(err),
  });
  return serviceError(500, "Internal server error");
}

/**
 * Business rules for favourites: ownership, duplicate handling, and the
 * translation of persistence failures into client-facing statuses.
 */
export class FavoritesService {
  constructor(private readonly repository: FavoritesRepository) {}

  public async getUserFavorites(userId: string): Promise<ServiceResult<FavoriteRestaurant[]>> {
    try {
      return { success: true, data: await this.repository.findByUser(userId) };
    } catch (err) {
      return toServiceError(err, { operation: "getUserFavorites", userId });
    }
  }

  public async createFavorite(favorite: NewFavorite): Promise<ServiceResult<FavoriteRestaurant>> {
    const { userId, restaurantId } = favorite;

    try {
      const existing = await this.repository.findByUserAndRestaurant(userId, restaurantId);

      if (existing) {
        logger.warn("Duplicate favorite", { userId, restaurantId });
        return serviceError(409, "Restaurant already in favorites");
      }

      return { success: true, data: await this.repository.create(favorite) };
    } catch (err) {
      return toServiceError(err, { operation: "createFavorite", userId, restaurantId });
    }
  }

  public async deleteFavorite(
    favoriteId: string,
    userId: string,
  ): Promise<ServiceResult<{ success: true }>> {
    try {
      const favorite = await this.repository.findById(favoriteId);

      if (!favorite) {
        logger.warn("Favorite not found for delete", { favoriteId, userId });
        return serviceError(404, "Favorite not found");
      }

      if (favorite.userId !== userId) {
        logger.warn("Forbidden favorite delete", { favoriteId, userId, ownerId: favorite.userId });
        return serviceError(403, "Cannot delete another user's favorite");
      }

      await this.repository.delete(favoriteId);

      return { success: true, data: { success: true } };
    } catch (err) {
      return toServiceError(err, { operation: "deleteFavorite", favoriteId, userId });
    }
  }
}
