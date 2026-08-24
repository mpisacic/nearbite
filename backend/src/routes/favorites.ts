import { Router } from "express";
import { FavoritesService } from "../services/favorites";
import { asyncHandler } from "../http/async-handler";
import { sendResult } from "../http/send-result";
import { withValidation } from "../validation/validate";
import { createFavoriteSchema, favoriteIdParamSchema } from "../validation/schemas";
import { logger } from "../logger";

export function createFavoritesRouter(favoritesService: FavoritesService): Router {
  const router = Router();

  // GET /api/v1/favorites — return all favorites for the authenticated user
  router.get(
    "/",
    asyncHandler(async (req, res) => {
      logger.info("GET /api/v1/favorites", { userId: req.userId });
      sendResult(res, await favoritesService.getUserFavorites(req.userId!));
    }),
  );

  // POST /api/v1/favorites — add item to user favorites
  router.post(
    "/",
    withValidation("body", createFavoriteSchema, async (body, req, res) => {
      logger.info("POST /api/v1/favorites", {
        userId: req.userId,
        restaurantId: body.restaurantId,
      });
      sendResult(res, await favoritesService.createFavorite({ ...body, userId: req.userId! }), 201);
    }),
  );

  // DELETE /api/v1/favorites/:id — remove item from user favorites
  router.delete(
    "/:id",
    withValidation("params", favoriteIdParamSchema, async ({ id }, req, res) => {
      logger.info("DELETE /api/v1/favorites/:id", { favoriteId: id, userId: req.userId });
      sendResult(res, await favoritesService.deleteFavorite(id, req.userId!));
    }),
  );

  return router;
}
