import type { GeocodeResponse } from "@nearbite/shared";
import type { ApiClient } from "./client";

export interface GeocodeParams {
  lat: number;
  lng: number;
}

export async function reverseGeocode(
  params: GeocodeParams,
  api: ApiClient,
): Promise<GeocodeResponse> {
  const qs = new URLSearchParams();
  qs.set("lat", String(params.lat));
  qs.set("lng", String(params.lng));

  return api.fetch<GeocodeResponse>(`/api/v1/geocode?${qs.toString()}`);
}
