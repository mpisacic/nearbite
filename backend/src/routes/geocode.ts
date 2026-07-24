import { Router, Request, Response } from "express";
import { config } from "../config";
import { reverseGeocode } from "../services/googlePlaces";
import type { GeocodeResponse } from "@nearbite/shared";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);

    if (isNaN(lat) || isNaN(lng)) {
      res
        .status(400)
        .json({ error: "lat and lng query params are required and must be numbers" });
      return;
    }

    // No mock for geocoding — always uses the live API
    const result: GeocodeResponse = await reverseGeocode(lat, lng);
    res.json(result);
  } catch (err) {
    console.error("Geocode error:", err);
    res.status(500).json({ error: "Failed to reverse geocode" });
  }
});

export default router;
