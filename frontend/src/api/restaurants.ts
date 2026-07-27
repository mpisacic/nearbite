import type { RestaurantDetail } from "@nearbite/shared";
import type { ApiClient } from "./client";

export async function getRestaurantsByIds(
  id: string,
  api: ApiClient,
): Promise<RestaurantDetail[]> {
  const qs = new URLSearchParams();
  qs.set("id", id);
  return api.fetch<RestaurantDetail[]>(`/api/v1/restaurant?${qs.toString()}`);
}
