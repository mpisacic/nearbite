import { Router, Request, Response } from "express";
import { config } from "../config";
import { nearbySearch, mapSearchResultToSummary } from "../services/googlePlaces";
import { mockSearch } from "../services/mockService";
import { haversineDistance } from "@nearbite/shared";
import type { SearchResponse } from "@nearbite/shared";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const lat = parseFloat(req.query.lat as string);
    const lng = parseFloat(req.query.lng as string);

    if (isNaN(lat) || isNaN(lng)) {
      res.status(400).json({ error: "lat and lng query params are required and must be numbers" });
      return;
    }

    const minRating = req.query.minRating
      ? parseFloat(req.query.minRating as string)
      : undefined;
    const page = Math.max(1, parseInt((req.query.page as string) ?? "1", 10) || 1);
    const pageSize = Math.min(
      20,
      Math.max(1, parseInt((req.query.pageSize as string) ?? "20", 10) || 20),
    );

    let results;

    if (config.googlePlacesApiMode === "mock") {
      results = mockSearch(lat, lng);
    } else {
      const googleResults = await nearbySearch(lat, lng);
      results = googleResults.map((r) =>
        mapSearchResultToSummary(
          r,
          haversineDistance(lat, lng, r.geometry.location.lat, r.geometry.location.lng),
        ),
      );
    }

    // Apply minRating filter (applied here so it works for both mock and live)
    const filtered = minRating
      ? results.filter((r) => r.rating >= minRating)
      : results;

    // Paginate
    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const start = (page - 1) * pageSize;
    const data = filtered.slice(start, start + pageSize);

    const response: SearchResponse = {
      data,
      pagination: { page, pageSize, total, totalPages },
    };

    res.json(response);
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: "Failed to search restaurants" });
  }
});

export default router;
