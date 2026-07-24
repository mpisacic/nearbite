// ── Pagination ──────────────────────────────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

// ── Restaurant Summary (search results) ─────────────────────────────────────────

export interface RestaurantSummary {
  id: string; // Google Place ID
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number; // overall score (1–5)
  isOpen: boolean;
  distance: number; // meters from search point (straight-line haversine)
}

// ── Restaurant Detail ────────────────────────────────────────────────────────────

export interface OpeningHours {
  openNow: boolean;
  periods: Array<{
    open: { day: number; hour: number; minute: number };
    close: { day: number; hour: number; minute: number };
  }>;
  weekdayText: string[];
}

export interface Review {
  author: string; // maps to Places API `author_name`
  rating: number; // maps to Places API `rating` (1–5)
  text: string; // maps to Places API `text`
  time: number; // Unix timestamp in seconds (maps to Places API `time`)
}

export interface RestaurantDetail {
  id: string;
  name: string;
  address: string;
  lat: number; // from Places API `geometry.location.lat`
  lng: number; // from Places API `geometry.location.lng`
  phoneNumber: string | null;
  website: string | null;
  isOpen: boolean; // from opening_hours.open_now
  openingHours: OpeningHours | null;
  images: string[]; // photo URLs (constructed via Places Photo API)
  rating: number; // total score (maps to Places API `rating`, e.g. 4.7)
  userRatingCount: number; // total number of ratings (maps to Places API `user_ratings_total`)
  reviews: Review[];
}

// ── Favorites ────────────────────────────────────────────────────────────────────

export interface CreateFavoriteRequest {
  restaurantId: string;
  name: string;
  comment: string; // max 500 characters
}

export interface FavoriteResponse {
  id: string;
  userId: string;
  restaurantId: string;
  name: string;
  comment: string;
  createdAt: string;
}

// ── Geocode ───────────────────────────────────────────────────────────────────────

export interface GeocodeResponse {
  address: string;       // formatted_address
  shortName: string;     // neighborhood, sublocality, or fallback
  lat: number;
  lng: number;
}

// ── Search ───────────────────────────────────────────────────────────────────────

export interface SearchRequest {
  lat: number;
  lng: number;
  minRating?: number;
  page?: number;
  pageSize?: number;
}

export type SearchResponse = PaginatedResponse<RestaurantSummary>;

export type RestaurantsResponse = RestaurantDetail[];

// ── Haversine ────────────────────────────────────────────────────────────────────

/**
 * Calculate straight-line distance in meters between two lat/lng points
 * using the Haversine formula.
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6_371_000; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}
