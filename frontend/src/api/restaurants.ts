import type { RestaurantDetail } from "@nearbite/shared";
import type { ApiClient } from "./client";

export async function getRestaurantsByIds(
  ids: string[],
  api: ApiClient,
): Promise<RestaurantDetail[]> {
  const qs = new URLSearchParams();
  qs.set("ids", ids.join(","));

  return api.fetch<RestaurantDetail[]>(`/api/v1/restaurants?${qs.toString()}`);
}
