import { useQuery, keepPreviousData } from "@tanstack/react-query";
import type { SearchParams, SearchResponse } from "@nearbite/shared";
import { useApi } from "./useApi";
import { searchRestaurants } from "../api/search";

export function useSearch(params: SearchParams) {
  const api = useApi();

  return useQuery<SearchResponse>({
    queryKey: [
      "search",
      params.latitude,
      params.longitude,
      params.minRating,
    ] as const,
    queryFn: () => searchRestaurants(params, api!),
    enabled: !!api && !isNaN(params.latitude) && !isNaN(params.longitude),
    placeholderData: keepPreviousData,
  });
}
