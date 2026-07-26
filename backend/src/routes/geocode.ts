import { Router, Request, Response } from "express";
import { GeocodeService } from "../services/geocode";

const router = Router();
const geocodeService = new GeocodeService();

router.get("/", async (req: Request, res: Response) => {
  const lat = req.query.lat as string;
  const lng = req.query.long as string;

  const result = await geocodeService.reverseGeocode(lat, lng);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
