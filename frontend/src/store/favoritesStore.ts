import { create } from "zustand";
import type { FavoriteResponse, CreateFavoriteRequest } from "@nearbite/shared";
import * as favoritesApi from "../api/favorites";

interface FavoritesState {
  favorites: FavoriteResponse[];
  loading: boolean;
  error: string | null;

  fetchFavorites: () => Promise<void>;
  addFavorite: (data: CreateFavoriteRequest) => Promise<FavoriteResponse>;
  removeFavorite: (id: string) => Promise<void>;
  getByRestaurantId: (restaurantId: string) => FavoriteResponse | undefined;
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favorites: [],
  loading: false,
  error: null,

  fetchFavorites: async () => {
    set({ loading: true, error: null });
    try {
      const favorites = await favoritesApi.getFavorites();
      set({ favorites, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  addFavorite: async (data) => {
    const created = await favoritesApi.addFavorite(data);
    set({ favorites: [...get().favorites, created] });
    return created;
  },

  removeFavorite: async (id) => {
    await favoritesApi.removeFavorite(id);
    set({ favorites: get().favorites.filter((f) => f.id !== id) });
  },

  getByRestaurantId: (restaurantId) => {
    return get().favorites.find((f) => f.restaurantId === restaurantId);
  },
}));
