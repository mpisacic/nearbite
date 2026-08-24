import { Router } from "express";
import { SearchService } from "../services/search";
import { sendResult } from "../http/send-result";
import { withValidation } from "../validation/validate";
import { searchQuerySchema } from "../validation/schemas";
import { logger } from "../logger";

export function createSearchRouter(searchService: SearchService): Router {
  const router = Router();

  // GET /api/v1/search — restaurants near a point
  router.get(
    "/",
    withValidation("query", searchQuerySchema, async (params, _req, res) => {
      logger.info("GET /api/v1/search", { ...params });
      sendResult(res, await searchService.searchNearby(params));
    }),
  );

  return router;
}
