import { SearchParams, SearchResponse } from "@nearbite/shared";
import { apiRequest } from "../api";
import { FIELD_MASK, PLACES_BASE_URL, SEARCH_RADIUS } from "./constants";
import { NearbySearchResponse } from "./types";
import { mapGooglePlaceSearchToSummary } from "./mappers";
import {
  ServiceResult,
  serviceError,
  parseUpstreamError,
} from "../../types/result";
import { logger } from "../../logger";

export class SearchService {
  public async searchNearby(
    params: SearchParams,
  ): Promise<ServiceResult<SearchResponse>> {
    const { latitude, longitude, minRating } = params;

    if (isNaN(latitude) || isNaN(longitude)) {
      logger.warn("Invalid latitude/longitude params", {
        latitude,
        longitude,
      });
      return serviceError(
        400,
        "'latitude' and 'longitude' query params are required and must be numbers",
      );
    }

    try {
      const body = {
        includedTypes: ["restaurant"],
        maxResultCount: 20,
        locationRestriction: {
          circle: {
            center: { latitude, longitude },
            radius: SEARCH_RADIUS,
          },
        },
      };

      const data = await apiRequest<NearbySearchResponse>(
        `${PLACES_BASE_URL}/places:searchNearby`,
        "POST",
        FIELD_MASK,
        body,
      );

      let results = (data.places ?? []).map((p) =>
        mapGooglePlaceSearchToSummary(p, latitude, longitude),
      );

      if (minRating !== undefined && !isNaN(minRating)) {
        results = results.filter((r) => r.rating >= minRating);
      }

      return {
        success: true,
        data: { results, radiusFromCenter: SEARCH_RADIUS },
      };
    } catch (err) {
      logger.error("Upstream search failed", {
        latitude,
        longitude,
        error: err instanceof Error ? err.message : err,
      });
      const { error, status } = parseUpstreamError(err);
      return serviceError(status, error);
    }
  }
}
