import { GeocodeResponse } from "@nearbite/shared";
import { GEOCODE_URL } from "./constants";
import { HttpClient } from "../../http/client";
import { ReverseGeocodeResponse, GoogleGeocodeResult } from "./types";
import { ServiceResult, serviceError } from "../../types/result";
import { upstreamFailure } from "../upstream";
import { GeocodeQuery } from "../../validation/schemas";
import { logger } from "../../logger";

/** Component types to name a point by, most specific first. */
const NAME_PRIORITY = ["sublocality", "locality"] as const;

type NameType = (typeof NAME_PRIORITY)[number];

export class GeocodeService {
  constructor(private readonly httpClient: HttpClient) {}

  public async reverseGeocode(params: GeocodeQuery): Promise<ServiceResult<GeocodeResponse>> {
    const { latitude, longitude } = params;

    try {
      const response = await this.httpClient.request<ReverseGeocodeResponse>({
        url: `${GEOCODE_URL}?location.latitude=${latitude}&location.longitude=${longitude}`,
        method: "GET",
      });
      const results = response.results ?? [];

      for (const type of NAME_PRIORITY) {
        const match = results.find((r) => r.types.includes(type));
        const name = match && this.extractName(match, type);

        if (match && name) {
          return { success: true, data: this.buildGeocodeResponse(match, name) };
        }
      }

      // Fall back to the first result, named by its locality component.
      const fallback = results[0];

      if (!fallback) {
        logger.warn("No geocode results", { latitude, longitude });
        return serviceError(404, "No geocode results found for this location");
      }

      const name = this.extractName(fallback, "locality");
      if (!name) {
        logger.warn("Could not extract locality name", { latitude, longitude });
        return serviceError(404, "Could not determine locality name for this location");
      }

      return { success: true, data: this.buildGeocodeResponse(fallback, name) };
    } catch (err) {
      return upstreamFailure("geocode", err, { latitude, longitude });
    }
  }

  private extractName(result: GoogleGeocodeResult, type: NameType): string | null {
    return result.addressComponents.find((a) => a.types.includes(type))?.shortText ?? null;
  }

  private buildGeocodeResponse(result: GoogleGeocodeResult, name: string): GeocodeResponse {
    return {
      name,
      latitude: result.location.latitude,
      longitude: result.location.longitude,
    };
  }
}
