import { Router, Request, Response } from "express";
import { FavoritesRepository } from "../services/favorites";
import { logger } from "../logger";
import { invalidateCache } from "../middleware/caching";

const router = Router();
const favoritesRepository = new FavoritesRepository();
const FAVORITES_CACHE_PATH = "/favorites";

// GET /api/v1/favorites — return all favorites for the authenticated user
router.get("/", async (req: Request, res: Response) => {
  logger.info(`GET on /api/v1/favorites with user id:${req.userId}`);

  const result = await favoritesRepository.getUserFavorites(req.userId!);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

// POST /api/v1/favorites — add item to user favorites
router.post("/", async (req: Request, res: Response) => {
  logger.info(
    `POST on /api/v1/favorites with user id ${req.userId} and body ${JSON.stringify(req.body)}`,
  );

  const result = await favoritesRepository.createFavorite({
    ...req.body,
    userId: req.userId!,
  });

  if (result.success) {
    invalidateCache(req.userId!, FAVORITES_CACHE_PATH);
    res.status(201).json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

// DELETE /api/v1/favorites/:id — remove item from user favorites
router.delete("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;

  logger.info(`DELETE on /api/v1/favorites with favorite id:${id}`);

  const result = await favoritesRepository.deleteFavorite(id, req.userId!);

  if (result.success) {
    invalidateCache(req.userId!, FAVORITES_CACHE_PATH);
    res.json({ success: true });
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
