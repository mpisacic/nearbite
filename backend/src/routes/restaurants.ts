import { Router, Request, Response } from "express";
import { RestaurantService } from "../services/restaurant";

const router = Router();
const restaurantService = new RestaurantService();

router.get("/", async (req: Request, res: Response) => {
  const placeId = req.query.id as string;

  const result = await restaurantService.getDetails(placeId);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
