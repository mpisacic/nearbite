import { RestaurantSummary } from "@nearbite/shared";
import { apiRequest } from "../api";
import { FIELD_MASK, PLACES_BASE_URL } from "./constants";
import { NearbySearchResponse } from "./types";
import { mapGooglePlaceSearchToSummary } from "./mappers";
import { ServiceResult, serviceError, parseUpstreamError } from "../../types/result";

export class SearchService {
  public async searchNearby(
    latRaw: string,
    longRaw: string,
    minRating?: number,
  ): Promise<ServiceResult<RestaurantSummary[]>> {
    const lat = parseFloat(latRaw);
    const long = parseFloat(longRaw);
    if (isNaN(lat) || isNaN(long)) {
      return serviceError(400, "lat and long query params are required and must be numbers");
    }

    try {
      const body = {
        includedTypes: ["restaurant"],
        maxResultCount: 20,
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: long },
            radius: 3000.0,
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
        mapGooglePlaceSearchToSummary(p, lat, long),
      );

      if (minRating !== undefined && !isNaN(minRating)) {
        results = results.filter((r) => r.rating >= minRating);
      }

      return { success: true, data: results };
    } catch (err) {
      const { error, status } = parseUpstreamError(err);
      return serviceError(status, error);
    }
  }
}
