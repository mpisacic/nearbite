import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { SearchResponse } from "@nearbite/shared";
import { useApi } from "./useApi";
import { searchRestaurants } from "../api/search";
import type { SearchParams } from "../api/search";

export function useSearch(params: SearchParams) {
  const api = useApi();

  return useQuery<SearchResponse>({
    queryKey: [
      "search",
      params.lat,
      params.lng,
      params.minRating,
      params.page ?? 1,
      params.pageSize ?? 20,
    ] as const,
    queryFn: () => searchRestaurants(params, api!),
    enabled: !!api && !isNaN(params.lat) && !isNaN(params.lng),
    placeholderData: keepPreviousData,
  });
}
