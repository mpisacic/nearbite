import type {
  RestaurantSummary,
  RestaurantDetail,
} from "@nearbite/shared";
import { haversineDistance } from "@nearbite/shared";
import mockRestaurants from "../mocks/restaurants.json";

const restaurants = mockRestaurants as RestaurantDetail[];

export function mockSearch(
  lat: number,
  lng: number,
): RestaurantSummary[] {
  const results = restaurants
    .map((r) => ({
      ...r,
      distance: haversineDistance(lat, lng, r.lat, r.lng),
    }))
    .filter((r) => r.distance <= 3_000)
    .map(
      (r): RestaurantSummary => ({
        id: r.id,
        name: r.name,
        address: r.address,
        lat: r.lat,
        lng: r.lng,
        rating: r.rating,
        isOpen: r.isOpen,
        distance: r.distance,
      }),
    )
    .sort((a, b) => a.distance - b.distance);

  return results;
}

export function mockGetByIds(ids: string[]): RestaurantDetail[] {
  const idSet = new Set(ids);
  return restaurants.filter((r) => idSet.has(r.id));
}

export function mockGetAllIds(): Set<string> {
  return new Set(restaurants.map((r) => r.id));
}
