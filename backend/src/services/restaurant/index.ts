import { RestaurantDetail } from "@nearbite/shared";
import { apiRequest } from "../api";
import { FIELD_MASK, PLACES_BASE_URL } from "./constants";
import { GooglePlaceDetailsResponse } from "./types";
import { mapGooglePlaceResultToDetails } from "./mappers";
import {
  ServiceResult,
  serviceError,
  parseUpstreamError,
} from "../../types/result";
import { logger } from "../../logger";

export class RestaurantService {
  public async getDetails(
    placeId: string,
  ): Promise<ServiceResult<RestaurantDetail>> {
    if (!placeId) {
      logger.warn("Missing place ID");
      return serviceError(400, "'id' query param is required");
    }

    try {
      const result = await apiRequest<GooglePlaceDetailsResponse>(
        `${PLACES_BASE_URL}/places/${encodeURIComponent(placeId)}`,
        "GET",
        FIELD_MASK,
        null,
      );
      return { success: true, data: mapGooglePlaceResultToDetails(result) };
    } catch (err) {
      logger.error("Upstream details fetch failed", {
        placeId,
        error: err instanceof Error ? err.message : err,
      });
      const { error, status } = parseUpstreamError(err);
      return serviceError(status, error);
    }
  }
}
