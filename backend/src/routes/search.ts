import { Router, Request, Response } from "express";
import { SearchParams } from "@nearbite/shared";
import { SearchService } from "../services/search";
import { logger } from "../logger";

const router = Router();
const searchService = new SearchService();

/** Parse `req.query` into the shared `SearchParams` shape. */
function parseSearchParams(req: Request): SearchParams {
  return {
    latitude: parseFloat(req.query.latitude as string),
    longitude: parseFloat(req.query.longitude as string),
    minRating: req.query.minRating
      ? parseFloat(req.query.minRating as string)
      : undefined,
  };
}

router.get("/", async (req: Request, res: Response) => {
  const params = parseSearchParams(req);

  logger.info(`GET on /api/v1/search with params:${JSON.stringify(params)}`);

  const result = await searchService.searchNearby(params);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
