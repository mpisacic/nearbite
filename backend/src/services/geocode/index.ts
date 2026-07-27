import { GeocodeParams, GeocodeResponse } from "@nearbite/shared";
import { GEOCODE_URL } from "./constants";
import { apiRequest } from "../api";
import { ReverseGeocodeResponse, GoogleGeocodeResult } from "./types";
import { ServiceResult, serviceError, parseUpstreamError } from "../../types/result";
import { logger } from "../../logger";

export class GeocodeService {
  public async reverseGeocode(params: GeocodeParams): Promise<ServiceResult<GeocodeResponse>> {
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
      const response = await apiRequest<ReverseGeocodeResponse>(url, "GET", null, null);
      const results = response.results;

      const sublocalityResult = results.find((r) => r.types.some((t) => t === "sublocality"));

      if (sublocalityResult) {
        const name = this.extractName(sublocalityResult, "sublocality");
        if (name) {
          return {
            success: true,
            data: this.buildGeocodeResponse(sublocalityResult, name),
          };
        }
      }

      // Priority 2: locality result
      const localityResult = results.find((r) => r.types.some((t) => t === "locality"));
      if (localityResult) {
        const name = this.extractName(localityResult, "locality");
        if (name) {
          return {
            success: true,
            data: this.buildGeocodeResponse(localityResult, name),
          };
        }
      }

      // Priority 3: premise or first result
      const fallbackResult = results[0];

      if (!fallbackResult) {
        logger.warn("No geocode results", { latitude, longitude });
        return serviceError(404, "No geocode results found for this location");
      }

      const name = this.extractName(fallbackResult, "locality");
      if (!name) {
        logger.warn("Could not extract locality name", { latitude, longitude });

        return serviceError(404, "Could not determine locality name for this location");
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

  private extractName(
    result: GoogleGeocodeResult,
    type: "locality" | "sublocality",
  ): string | null {
    return result.addressComponents.find((a) => a.types.some((t) => t === type))?.shortText ?? null;
  }

  private buildGeocodeResponse(result: GoogleGeocodeResult, name: string): GeocodeResponse {
    return {
      name,
      latitude: result.location.latitude,
      longitude: result.location.longitude,
    };
  }
}
