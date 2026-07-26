import { Router, Request, Response } from "express";
import { SearchService } from "../services/search";

const router = Router();
const searchService = new SearchService();

router.get("/", async (req: Request, res: Response) => {
  const lat = req.query.lat as string;
  const long = req.query.long as string;
  const minRating = req.query.minRating
    ? parseFloat(req.query.minRating as string)
    : undefined;

  const result = await searchService.searchNearby(lat, long, minRating);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
