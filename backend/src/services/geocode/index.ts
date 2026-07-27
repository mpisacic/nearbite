import { GeocodeParams, GeocodeResponse } from "@nearbite/shared";
import { GEOCODE_URL } from "./constants";
import { apiRequest } from "../api";
import { ReverseGeocodeResponse, GoogleGeocodeResult } from "./types";
import {
  ServiceResult,
  serviceError,
  parseUpstreamError,
} from "../../types/result";
import { logger } from "../../logger";

export class GeocodeService {
  public async reverseGeocode(
    params: GeocodeParams,
  ): Promise<ServiceResult<GeocodeResponse>> {
    const { latitude, longitude } = params;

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
      const url = `${GEOCODE_URL}?location.latitude=${latitude}&location.longitude=${longitude}`;
      const response = await apiRequest<ReverseGeocodeResponse>(
        url,
        "GET",
        null,
        null,
      );
      const results = response.results;

      // Priority 1: plus_code result (best approximation)
      const plusCodeResult = results.find((r) =>
        r.types.some((t) => t === "plus_code"),
      );
      if (plusCodeResult) {
        const name = this.extractLocality(plusCodeResult);
        if (name) {
          return {
            success: true,
            data: this.buildGeocodeResponse(plusCodeResult, name),
          };
        }
      }

      // Priority 2: locality result
      const withLocality = results.find((r) =>
        r.types.some((t) => t === "locality"),
      );
      if (withLocality) {
        const name = this.extractLocality(withLocality);
        if (name) {
          return {
            success: true,
            data: this.buildGeocodeResponse(withLocality, name),
          };
        }
      }

      // Priority 3: premise or first result
      const fallbackResult =
        results.find((r) => r.types.some((t) => t === "premise")) ?? results[0];

      if (!fallbackResult) {
        logger.warn("No geocode results", { latitude, longitude });
        return serviceError(404, "No geocode results found for this location");
      }

      const name = this.extractLocality(fallbackResult);
      if (!name) {
        logger.warn("Could not extract locality name", { latitude, longitude });

        return serviceError(
          404,
          "Could not determine locality name for this location",
        );
      }

      return {
        success: true,
        data: this.buildGeocodeResponse(fallbackResult, name),
      };
    } catch (err) {
      logger.error("Upstream geocode failed", {
        latitude,
        longitude,
        error: err instanceof Error ? err.message : err,
      });
      const { error, status } = parseUpstreamError(err);
      return serviceError(status, error);
    }
  }

  private extractLocality(result: GoogleGeocodeResult): string | null {
    return (
      result.addressComponents.find((a) =>
        a.types.some((t) => t === "locality"),
      )?.shortText ?? null
    );
  }

  private buildGeocodeResponse(
    result: GoogleGeocodeResult,
    name: string,
  ): GeocodeResponse {
    return {
      name,
      latitude: result.location.latitude,
      longitude: result.location.longitude,
    };
  }
}
