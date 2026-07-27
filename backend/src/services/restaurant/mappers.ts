import { OpeningHours, RestaurantDetail, Review } from "@nearbite/shared";
import { GooglePlaceDetailsResponse } from "./types";
import { PLACES_BASE_URL } from "./constants";

function photoUrl(photoName: string): string {
  return `${PLACES_BASE_URL}/${photoName}/media?maxWidthPx=800`;
}

export function mapGooglePlaceResultToDetails(
  place: GooglePlaceDetailsResponse,
): RestaurantDetail {
  const openingHours: OpeningHours | null = place.regularOpeningHours
    ? {
        openNow: place.regularOpeningHours.openNow,
        periods: (place.regularOpeningHours.periods ?? []).map((p) => ({
          open: { day: p.open.day, hour: p.open.hour, minute: p.open.minute },
          close: {
            day: p.close.day,
            hour: p.close.hour,
            minute: p.close.minute,
          },
        })),
        weekdayText: place.regularOpeningHours.weekdayDescriptions ?? [],
      }
    : null;

  const images = (place.photos ?? []).map((p) => photoUrl(p.name));

  const reviews: Review[] = (place.reviews ?? []).map((rev) => ({
    author: rev.authorAttribution.displayName,
    rating: rev.rating,
    text: rev.text.text,
    time: Math.round(new Date(rev.publishTime).getTime() / 1000),
  }));

  return {
    id: place.id,
    name: place.displayName.text,
    address: place.formattedAddress,
    latitude: place.location?.latitude ?? 0,
    longitude: place.location?.longitude ?? 0,
    phoneNumber: place.nationalPhoneNumber ?? null,
    website: place.websiteUri ?? null,
    isOpen: place.regularOpeningHours?.openNow ?? false,
    openingHours,
    images,
    rating: place.rating ?? 0,
    userRatingCount: place.userRatingCount ?? 0,
    reviews,
  };
}
