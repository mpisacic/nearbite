import type { SearchResponse } from "@nearbite/shared";
import type { ApiClient } from "./client";

export interface SearchParams {
  lat: number;
  lng: number;
  minRating?: number;
  page?: number;
  pageSize?: number;
}

export async function searchRestaurants(
  params: SearchParams,
  api: ApiClient,
): Promise<SearchResponse> {
  const qs = new URLSearchParams();
  qs.set("lat", String(params.lat));
  qs.set("lng", String(params.lng));

  if (params.minRating !== undefined) {
    qs.set("minRating", String(params.minRating));
  }

  if (params.page !== undefined) {
    qs.set("page", String(params.page));
  }

  if (params.pageSize !== undefined) {
    qs.set("pageSize", String(params.pageSize));
  }

  return api.fetch<SearchResponse>(`/api/v1/search?${qs.toString()}`);
}
