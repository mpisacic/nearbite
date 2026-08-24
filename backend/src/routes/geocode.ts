import { Router } from "express";
import { GeocodeService } from "../services/geocode";
import { sendResult } from "../http/send-result";
import { withValidation } from "../validation/validate";
import { geocodeQuerySchema } from "../validation/schemas";
import { logger } from "../logger";

export function createGeocodeRouter(geocodeService: GeocodeService): Router {
  const router = Router();

  // GET /api/v1/geocode — reverse-geocode a point to a place name
  router.get(
    "/",
    withValidation("query", geocodeQuerySchema, async (params, _req, res) => {
      logger.info("GET /api/v1/geocode", { ...params });
      sendResult(res, await geocodeService.reverseGeocode(params));
    }),
  );

  return router;
}
