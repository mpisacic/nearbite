import { CreateFavoriteRequest, FavoriteRestaurant } from "@nearbite/shared";
import { PrismaClient } from "@prisma/client";
import { validateCreateFavoriteBody } from "./validators";
import { ServiceResult, serviceError } from "../../types/result";

export class FavoritesRepository {
  private prismaClient = new PrismaClient();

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
    } catch (err: any) {
      return serviceError(500, err.message || "Unexpected error");
    }
  }

  public async createFavorite(
    data: CreateFavoriteRequest & { userId: string },
  ): Promise<ServiceResult<FavoriteRestaurant>> {
    try {
      const validationResult = validateCreateFavoriteBody(data);

      if (validationResult.validationErrors.length > 0) {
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
    } catch (err: any) {
      return serviceError(500, err.message || "Unexpected error");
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
        return serviceError(404, "Favorite not found");
      }

      if (favorite.userId !== userId) {
        return serviceError(403, "Cannot delete another user's favorite");
      }

      await this.prismaClient.favorite.delete({ where: { id: favoriteId } });

      return { success: true, data: undefined };
    } catch (err: any) {
      return serviceError(500, err.message || "Unknown error");
    }
  }
}
