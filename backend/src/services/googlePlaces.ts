import { config } from "../config";
import type {
  RestaurantSummary,
  RestaurantDetail,
  OpeningHours,
  Review,
} from "@nearbite/shared";

import type { GeocodeResponse } from "@nearbite/shared";

const PLACES_BASE = "https://maps.googleapis.com/maps/api/place";
const GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json";

function photoUrl(photoReference: string): string {
  return `${PLACES_BASE}/photo?maxwidth=800&photo_reference=${photoReference}&key=${config.googlePlacesApiKey}`;
}

interface GooglePlaceSearchResult {
  place_id: string;
  name: string;
  vicinity: string;
  geometry: { location: { lat: number; lng: number } };
  rating?: number;
  opening_hours?: { open_now: boolean };
  user_ratings_total?: number;
}

interface GooglePlaceDetailsResult {
  place_id: string;
  name: string;
  formatted_address: string;
  geometry?: { location: { lat: number; lng: number } };
  formatted_phone_number?: string;
  website?: string;
  opening_hours?: {
    open_now: boolean;
    periods?: Array<{
      open: { day: number; hour: number; minute: number };
      close: { day: number; hour: number; minute: number };
    }>;
    weekday_text?: string[];
  };
  photos?: Array<{ photo_reference: string }>;
  rating?: number;
  user_ratings_total?: number;
  reviews?: Array<{
    author_name: string;
    rating: number;
    text: string;
    time: number;
  }>;
}

export async function nearbySearch(
  lat: number,
  lng: number,
): Promise<GooglePlaceSearchResult[]> {
  const url = `${PLACES_BASE}/nearbysearch/json?location=${lat},${lng}&radius=3000&type=restaurant&key=${config.googlePlacesApiKey}`;

  const res = await fetch(url);
  const data = await res.json();

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    throw new Error(`Google Places API error: ${data.status} — ${data.error_message || ""}`);
  }

  return data.results ?? [];
}

export async function placeDetails(
  placeId: string,
): Promise<GooglePlaceDetailsResult> {
  const url = `${PLACES_BASE}/details/json?place_id=${placeId}&fields=place_id,name,geometry,formatted_address,formatted_phone_number,website,opening_hours,photos,rating,user_ratings_total,reviews&key=${config.googlePlacesApiKey}`;

  const res = await fetch(url);
  const data = await res.json();

  if (data.status !== "OK") {
    throw new Error(`Google Places API error: ${data.status} — ${data.error_message || ""}`);
  }

  return data.result;
}

export function mapSearchResultToSummary(
  r: GooglePlaceSearchResult,
  distance: number,
): RestaurantSummary {
  return {
    id: r.place_id,
    name: r.name,
    address: r.vicinity,
    lat: r.geometry.location.lat,
    lng: r.geometry.location.lng,
    rating: r.rating ?? 0,
    isOpen: r.opening_hours?.open_now ?? false,
    distance,
  };
}

interface GoogleGeocodeResult {
  formatted_address: string;
  types: string[];
  address_components: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
  geometry: { location: { lat: number; lng: number } };
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<GeocodeResponse> {
  const url = `${GEOCODE_URL}?latlng=${lat},${lng}&key=${config.googlePlacesApiKey}`;

  const res = await fetch(url);
  const data = await res.json();

  if (data.status !== "OK" || !data.results?.length) {
    throw new Error(
      `Geocoding API error: ${data.status} — ${data.error_message || "no results"}`,
    );
  }

  const results: GoogleGeocodeResult[] = data.results;

  // Prefer neighborhood or sublocality; fall back to first result
  const short = results.find((r) =>
    r.types.some((t) => t === "neighborhood" || t === "sublocality"),
  );

  return {
    address: results[0].formatted_address,
    shortName: short?.formatted_address ?? results[0].formatted_address,
    lat: results[0].geometry.location.lat,
    lng: results[0].geometry.location.lng,
  };
}

export function mapPlaceDetailsToDetail(
  r: GooglePlaceDetailsResult,
): RestaurantDetail {
  const openingHours: OpeningHours | null = r.opening_hours
    ? {
        openNow: r.opening_hours.open_now,
        periods: (r.opening_hours.periods ?? []).map((p) => ({
          open: { day: p.open.day, hour: p.open.hour, minute: p.open.minute },
          close: { day: p.close.day, hour: p.close.hour, minute: p.close.minute },
        })),
        weekdayText: r.opening_hours.weekday_text ?? [],
      }
    : null;

  const images = (r.photos ?? []).map((p) => photoUrl(p.photo_reference));

  const reviews: Review[] = (r.reviews ?? []).map((rev) => ({
    author: rev.author_name,
    rating: rev.rating,
    text: rev.text,
    time: rev.time,
  }));

  return {
    id: r.place_id,
    name: r.name,
    address: r.formatted_address,
    lat: r.geometry?.location?.lat ?? 0,
    lng: r.geometry?.location?.lng ?? 0,
    phoneNumber: r.formatted_phone_number ?? null,
    website: r.website ?? null,
    isOpen: r.opening_hours?.open_now ?? false,
    openingHours,
    images,
    rating: r.rating ?? 0,
    userRatingCount: r.user_ratings_total ?? 0,
    reviews,
  };
}
