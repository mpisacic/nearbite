import type { RestaurantDetail } from "@nearbite/shared";
import { apiFetch } from "./client";

export async function getRestaurantsByIds(
  ids: string[],
): Promise<RestaurantDetail[]> {
  const qs = new URLSearchParams();
  qs.set("ids", ids.join(","));

  return apiFetch<RestaurantDetail[]>(`/api/v1/restaurants?${qs.toString()}`);
}
