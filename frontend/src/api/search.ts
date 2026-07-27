import type { SearchParams, SearchResponse } from "@nearbite/shared";
import type { ApiClient } from "./client";

export async function searchRestaurants(
  params: SearchParams,
  api: ApiClient,
): Promise<SearchResponse> {
  const qs = new URLSearchParams();
  qs.set("latitude", String(params.latitude));
  qs.set("longitude", String(params.longitude));

  if (params.minRating !== undefined) {
    qs.set("minRating", String(params.minRating));
  }

  return api.fetch<SearchResponse>(`/api/v1/search?${qs.toString()}`);
}
