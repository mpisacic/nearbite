export interface GoogleGeocodeResult {
  placeId: string;
  location: {
    latitude: number;
    longitude: number;
  };
  formattedAddress: string;
  types: string[];
  addressComponents: Array<{
    longText: string;
    shortText: string;
    types: string[];
  }>;
}

export interface ReverseGeocodeResponse {
  results: GoogleGeocodeResult[];
}
