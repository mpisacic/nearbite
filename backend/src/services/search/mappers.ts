import { RestaurantSummary } from "@nearbite/shared";
import { GooglePlaceSummaryResponse } from "./types";
import { haversineDistance } from "./utils";

export function mapGooglePlaceSearchToSummary(
  place: GooglePlaceSummaryResponse,
  centerLatitude: number,
  centerLongitude: number,
): RestaurantSummary {
  const distance = haversineDistance(
    centerLatitude,
    centerLongitude,
    place.location.latitude,
    place.location.longitude,
  );

  return {
    id: place.id,
    name: place.displayName.text,
    address: place.shortFormattedAddress,
    latitude: place.location.latitude,
    longitude: place.location.longitude,
    rating: place.rating ?? 0,
    isOpen: place.regularOpeningHours?.openNow ?? false,
    distance,
  };
}
