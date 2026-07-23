import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { FavoriteResponse, CreateFavoriteRequest } from "@nearbite/shared";
import * as favoritesApi from "../api/favorites";

export const favoritesQueryKey = ["favorites"] as const;

export function useFavorites() {
  return useQuery({
    queryKey: favoritesQueryKey,
    queryFn: favoritesApi.getFavorites,
  });
}

export function useAddFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateFavoriteRequest) => favoritesApi.addFavorite(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: favoritesQueryKey });
    },
  });
}

export function useRemoveFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => favoritesApi.removeFavorite(id),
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
): FavoriteResponse | undefined {
  const favorites = queryClient.getQueryData<FavoriteResponse[]>(
    favoritesQueryKey,
  );
  return favorites?.find((f) => f.restaurantId === restaurantId);
}
