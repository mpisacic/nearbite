import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { FavoriteRestaurant, CreateFavoriteRequest } from "@nearbite/shared";
import { useApi } from "./useApi";
import * as favoritesApi from "../api/favorites";
import { useSnackbar } from "../stores/snackbarProvider";

export const favoritesQueryKey = ["favorites"] as const;

export function useFavorites() {
  const api = useApi();
  const { showSnackbar } = useSnackbar();

  const query = useQuery({
    queryKey: favoritesQueryKey,
    queryFn: () => favoritesApi.getFavorites(api!),
    enabled: !!api,
  });

  useEffect(() => {
    if (query.isError) {
      showSnackbar("Failed to load favorites", "error");
    }
  }, [query.isError, showSnackbar]);

  return query;
}

export function useAddFavorite() {
  const api = useApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFavoriteRequest) => favoritesApi.addFavorite(data, api!),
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
 * Use only from event handlers, not render bodies (it won't update the UI
 * when the cache changes) — for that, use `useIsFavorite` instead.
 * Returns undefined if data hasn't been fetched yet or the restaurant isn't favorited.
 */
export function getFavoriteByRestaurantId(
  queryClient: ReturnType<typeof useQueryClient>,
  restaurantId: string,
): FavoriteRestaurant | null {
  const favorites = queryClient.getQueryData<FavoriteRestaurant[]>(favoritesQueryKey);

  return favorites?.find((f) => f.restaurantId === restaurantId) ?? null;
}

/**
 * Reactive favorite check — subscribes to the favorites cache via `select`
 * so it re-renders whenever the list changes (e.g. after an add/remove
 * mutation invalidates it), without triggering its own fetch.
 */
export function useIsFavorite(restaurantId: string | undefined): boolean {
  const api = useApi();

  const { data } = useQuery({
    queryKey: favoritesQueryKey,
    queryFn: () => favoritesApi.getFavorites(api!),
    enabled: false,
    select: (favorites) => favorites.some((f) => f.restaurantId === restaurantId),
  });

  return !!restaurantId && !!data;
}

/**
 * Reactive lookup of a restaurant's favorite comment — subscribes to the
 * favorites cache via `select` so it re-renders whenever the list changes.
 */
export function useFavoriteComment(restaurantId: string | undefined): string | undefined {
  const api = useApi();

  const { data } = useQuery({
    queryKey: favoritesQueryKey,
    queryFn: () => favoritesApi.getFavorites(api!),
    enabled: false,
    select: (favorites) => favorites.find((f) => f.restaurantId === restaurantId)?.comment,
  });

  return restaurantId ? data : undefined;
}
