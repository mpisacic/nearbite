import { useQuery } from "@tanstack/react-query";
import type { RestaurantDetail } from "@nearbite/shared";
import { useApi } from "./useApi";
import { getRestaurantsByIds } from "../api/restaurants";

export function useRestaurant(id: string | undefined) {
  const api = useApi();

  return useQuery<RestaurantDetail | null>({
    queryKey: ["restaurant", id] as const,
    queryFn: () =>
      getRestaurantsByIds([id!], api!).then((data) => data[0] ?? null),
    enabled: !!api && !!id,
  });
}
