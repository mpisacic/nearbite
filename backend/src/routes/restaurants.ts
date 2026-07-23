import { Router, Request, Response } from "express";
import { config } from "../config";
import { placeDetails, mapPlaceDetailsToDetail } from "../services/googlePlaces";
import { mockGetByIds } from "../services/mockService";
import type { RestaurantDetail } from "@nearbite/shared";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const idsParam = req.query.ids as string;

    if (!idsParam) {
      res.status(400).json({ error: "ids query param is required (comma-separated Place IDs)" });
      return;
    }

    const ids = idsParam.split(",").map((s) => s.trim()).filter(Boolean);

    if (ids.length === 0) {
      res.json([]);
      return;
    }

    let results: RestaurantDetail[];

    if (config.googlePlacesApiMode === "mock") {
      results = mockGetByIds(ids);
    } else {
      const details = await Promise.all(
        ids.map((id) => placeDetails(id).catch((err) => {
          console.error(`Failed to fetch details for ${id}:`, err);
          return null;
        })),
      );
      results = details
        .filter((d): d is NonNullable<typeof d> => d !== null)
        .map(mapPlaceDetailsToDetail);
    }

    res.json(results);
  } catch (err) {
    console.error("Restaurants error:", err);
    res.status(500).json({ error: "Failed to fetch restaurant details" });
  }
});

export default router;
