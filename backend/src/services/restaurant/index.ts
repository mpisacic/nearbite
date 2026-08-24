import { RestaurantDetail } from "@nearbite/shared";
import { HttpClient } from "../../http/client";
import { FIELD_MASK, PLACES_BASE_URL } from "./constants";
import { GooglePlaceDetailsResponse } from "./types";
import { mapGooglePlaceResultToDetails } from "./mappers";
import { ServiceResult } from "../../types/result";
import { upstreamFailure } from "../upstream";

export class RestaurantService {
  constructor(private readonly httpClient: HttpClient) {}

  public async getDetails(placeId: string): Promise<ServiceResult<RestaurantDetail>> {
    try {
      const result = await this.httpClient.request<GooglePlaceDetailsResponse>({
        url: `${PLACES_BASE_URL}/places/${encodeURIComponent(placeId)}`,
        method: "GET",
        fieldMask: FIELD_MASK,
      });
      return { success: true, data: mapGooglePlaceResultToDetails(result) };
    } catch (err) {
      return upstreamFailure("place details", err, { placeId });
    }
  }
}
