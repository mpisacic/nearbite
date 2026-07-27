import { useQuery } from "@tanstack/react-query";
import type { RestaurantDetail } from "@nearbite/shared";
import { useApi } from "./useApi";
import { getRestaurantById } from "../api/restaurant";

export function useRestaurant(id: string | undefined) {
  const api = useApi();

  return useQuery<RestaurantDetail | null>({
    queryKey: ["restaurant", id] as const,
    queryFn: () => getRestaurantById(id!, api!),
    enabled: !!api && !!id,
  });
}
