// ── Restaurant Summary (search results) ─────────────────────────────────────────

export interface RestaurantSummary {
  id: string; // Google Place ID
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  rating: number;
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
  author: string; // maps to New Places API `authorAttribution.displayName`
  rating: number; // maps to New Places API `rating` (1–5)
  text: string; // maps to New Places API `text.text`
  time: number; // Unix timestamp in seconds (converted from ISO 8601 `publishTime`)
}

export interface RestaurantDetail {
  id: string;
  name: string;
  address: string;
  lat: number; // from New Places API `location.latitude`
  lng: number; // from New Places API `location.longitude`
  phoneNumber: string | null;
  website: string | null;
  isOpen: boolean; // from regularOpeningHours.openNow
  openingHours: OpeningHours | null;
  images: string[]; // photo URLs (constructed via New Places Photo API /media endpoint)
  rating: number; // total score (maps to New Places API `rating`, e.g. 4.7)
  userRatingCount: number; // total number of ratings (maps to New Places API `userRatingCount`)
  reviews: Review[];
}

// ── Favorites ────────────────────────────────────────────────────────────────────

export interface CreateFavoriteRequest {
  restaurantId: string;
  name: string;
  comment: string; // max 500 characters
}

export interface FavoriteRestaurant {
  id: string;
  userId: string;
  restaurantId: string;
  name: string;
  comment: string;
  createdAt: string;
}

// ── Geocode ───────────────────────────────────────────────────────────────────────

export interface GeocodeResponse {
  name: string;
  latitude: number;
  longitude: number;
}

export type SearchResponse = {
  results: RestaurantSummary[];
  radiusFromCenter: number;
};

export type RestaurantsResponse = RestaurantDetail[];

// ── API Query Parameters ────────────────────────────────────────────────────────

export interface SearchParams {
  latitude: number;
  longitude: number;
  minRating?: number;
}

export interface GeocodeParams {
  latitude: number;
  longitude: number;
}
