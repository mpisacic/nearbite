import type { FavoriteResponse, CreateFavoriteRequest } from "@nearbite/shared";
import type { ApiClient } from "./client";

export async function getFavorites(api: ApiClient): Promise<FavoriteResponse[]> {
  return api.fetch<FavoriteResponse[]>("/api/v1/favorites");
}

export async function addFavorite(
  data: CreateFavoriteRequest,
  api: ApiClient,
): Promise<FavoriteResponse> {
  return api.fetch<FavoriteResponse>("/api/v1/favorites", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function removeFavorite(id: string, api: ApiClient): Promise<void> {
  await api.fetch<{ success: boolean }>(`/api/v1/favorites/${id}`, {
    method: "DELETE",
  });
}
