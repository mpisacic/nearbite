import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { SearchResponse } from "@nearbite/shared";
import { searchRestaurants } from "../api/search";
import type { SearchParams } from "../api/search";

export function useSearch(params: SearchParams) {
  return useQuery<SearchResponse>({
    queryKey: [
      "search",
      params.lat,
      params.lng,
      params.minRating,
      params.page ?? 1,
      params.pageSize ?? 20,
    ] as const,
    queryFn: () => searchRestaurants(params),
    enabled: !isNaN(params.lat) && !isNaN(params.lng),
    placeholderData: keepPreviousData,
  });
}
