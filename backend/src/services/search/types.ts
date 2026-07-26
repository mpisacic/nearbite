export interface GooglePlaceSummaryResponse {
  id: string;
  displayName: { text: string; languageCode: string };
  shortFormattedAddress: string;
  nationalPhoneNumber: string;
  websiteUri: string;
  regularOpeningHours: { openNow: boolean };
  location: { latitude: number; longitude: number };
  rating: number;
}

export interface NearbySearchResponse {
  places: GooglePlaceSummaryResponse[];
}
