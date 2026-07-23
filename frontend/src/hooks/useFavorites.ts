import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { FavoriteResponse, CreateFavoriteRequest } from "@nearbite/shared";
import { useApi } from "./useApi";
import * as favoritesApi from "../api/favorites";

export const favoritesQueryKey = ["favorites"] as const;

export function useFavorites() {
  const api = useApi();

  return useQuery({
    queryKey: favoritesQueryKey,
    queryFn: () => favoritesApi.getFavorites(api!),
    enabled: !!api,
  });
}

export function useAddFavorite() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFavoriteRequest) =>
      favoritesApi.addFavorite(data, api!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: favoritesQueryKey });
    },
  });
}

export function useRemoveFavorite() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => favoritesApi.removeFavorite(id, api!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: favoritesQueryKey });
    },
  });
}

/**
 * Synchronous lookup from the query cache — no hook re-render.
 * Returns undefined if data hasn't been fetched yet or the restaurant isn't favorited.
 */
export function getFavoriteByRestaurantId(
  queryClient: ReturnType<typeof useQueryClient>,
  restaurantId: string,
): FavoriteResponse | null {
  const favorites =
    queryClient.getQueryData<FavoriteResponse[]>(favoritesQueryKey);

  return favorites?.find((f) => f.restaurantId === restaurantId) ?? null;
}
