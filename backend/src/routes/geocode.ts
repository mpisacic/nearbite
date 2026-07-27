import { Router, Request, Response } from "express";
import { GeocodeParams } from "@nearbite/shared";
import { GeocodeService } from "../services/geocode";

const router = Router();
const geocodeService = new GeocodeService();

/** Parse `req.query` into the shared `GeocodeParams` shape. */
function parseGeocodeParams(req: Request): GeocodeParams {
  return {
    latitude: parseFloat(req.query.latitude as string),
    longitude: parseFloat(req.query.longitude as string),
  };
}

router.get("/", async (req: Request, res: Response) => {
  const params = parseGeocodeParams(req);

  const result = await geocodeService.reverseGeocode(params);

  if (result.success) {
    res.json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
});

export default router;
