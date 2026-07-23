import { useQuery } from "@tanstack/react-query";
import type { RestaurantDetail } from "@nearbite/shared";
import { getRestaurantsByIds } from "../api/restaurants";

export function useRestaurant(id: string | undefined) {
  return useQuery<RestaurantDetail | null>({
    queryKey: ["restaurant", id] as const,
    queryFn: () =>
      getRestaurantsByIds([id!]).then((data) => data[0] ?? null),
    enabled: !!id,
  });
}
