import type { GeocodeParams, GeocodeResponse } from "@nearbite/shared";
import type { ApiClient } from "./client";

export async function reverseGeocode(
  params: GeocodeParams,
  api: ApiClient,
): Promise<GeocodeResponse> {
  const qs = new URLSearchParams();
  qs.set("latitude", String(params.latitude));
  qs.set("longitude", String(params.longitude));

  return api.fetch<GeocodeResponse>(`/api/v1/geocode?${qs.toString()}`);
}
