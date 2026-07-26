export interface GooglePlaceDetailsResponse {
  id: string;
  displayName: { text: string; languageCode: string };
  shortFormattedAddress: string;
  formattedAddress: string;
  location: { latitude: number; longitude: number };
  nationalPhoneNumber: string;
  websiteUri: string;
  regularOpeningHours: {
    openNow: boolean;
    periods: Array<{
      open: { day: number; hour: number; minute: number };
      close: { day: number; hour: number; minute: number };
    }>;
    weekdayDescriptions: string[];
  };
  photos: Array<{ name: string }>;
  rating: number;
  userRatingCount: number;
  reviews: Array<{
    authorAttribution: { displayName: string; uri: string };
    rating: number;
    text: { text: string; languageCode: string };
    publishTime: string; // ISO 8601
    relativePublishTimeDescription: string;
  }>;
}
