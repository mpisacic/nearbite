import type { FavoriteResponse, CreateFavoriteRequest } from "@nearbite/shared";
import { apiFetch } from "./client";

export async function getFavorites(): Promise<FavoriteResponse[]> {
  return apiFetch<FavoriteResponse[]>("/api/v1/favorites");
}

export async function addFavorite(
  data: CreateFavoriteRequest,
): Promise<FavoriteResponse> {
  return apiFetch<FavoriteResponse>("/api/v1/favorites", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function removeFavorite(id: string): Promise<void> {
  await apiFetch<{ success: boolean }>(`/api/v1/favorites/${id}`, {
    method: "DELETE",
  });
}
