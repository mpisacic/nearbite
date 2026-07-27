import { Router, Request, Response } from "express";
import { RestaurantService } from "../services/restaurant";
import { logger } from "../logger";

const router = Router();
const restaurantService = new RestaurantService();

router.get("/", async (req: Request, res: Response) => {
  const placeId = req.query.id as string;
  logger.info(`GET on /api/v1/restaurant with placeId:${placeId}`);

  const result = await restaurantService.getDetails(placeId);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
