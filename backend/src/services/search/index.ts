import { SearchResponse } from "@nearbite/shared";
import { HttpClient } from "../../http/client";
import { FIELD_MASK, PLACES_BASE_URL, SEARCH_RADIUS } from "./constants";
import { NearbySearchResponse } from "./types";
import { mapGooglePlaceSearchToSummary } from "./mappers";
import { ServiceResult } from "../../types/result";
import { upstreamFailure } from "../upstream";
import { SearchQuery } from "../../validation/schemas";

export class SearchService {
  constructor(private readonly httpClient: HttpClient) {}

  public async searchNearby(params: SearchQuery): Promise<ServiceResult<SearchResponse>> {
    const { latitude, longitude, minRating } = params;

    try {
      const data = await this.httpClient.request<NearbySearchResponse>({
        url: `${PLACES_BASE_URL}/places:searchNearby`,
        method: "POST",
        fieldMask: FIELD_MASK,
        body: {
          includedTypes: ["restaurant"],
          maxResultCount: 20,
          locationRestriction: {
            circle: {
              center: { latitude, longitude },
              radius: SEARCH_RADIUS,
            },
          },
        },
      });

      let results = (data.places ?? []).map((p) =>
        mapGooglePlaceSearchToSummary(p, latitude, longitude),
      );

      if (minRating !== undefined) {
        results = results.filter((r) => r.rating >= minRating);
      }

      return {
        success: true,
        data: { results, radiusFromCenter: SEARCH_RADIUS },
      };
    } catch (err) {
      return upstreamFailure("search", err, { latitude, longitude });
    }
  }
}
