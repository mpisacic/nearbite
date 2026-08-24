import { Router } from "express";
import { RestaurantService } from "../services/restaurant";
import { sendResult } from "../http/send-result";
import { withValidation } from "../validation/validate";
import { restaurantQuerySchema } from "../validation/schemas";
import { logger } from "../logger";

export function createRestaurantRouter(restaurantService: RestaurantService): Router {
  const router = Router();

  // GET /api/v1/restaurant — full details for one place
  router.get(
    "/",
    withValidation("query", restaurantQuerySchema, async ({ id }, _req, res) => {
      logger.info("GET /api/v1/restaurant", { placeId: id });
      sendResult(res, await restaurantService.getDetails(id));
    }),
  );

  return router;
}
