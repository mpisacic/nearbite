import { useQuery } from "@tanstack/react-query";
import type { GeocodeResponse } from "@nearbite/shared";
import { useApi } from "./useApi";
import { reverseGeocode } from "../api/geocode";

export function useGeocode(lat: number, lng: number) {
  const api = useApi();

  return useQuery<GeocodeResponse>({
    queryKey: ["geocode", lat, lng] as const,
    queryFn: () => reverseGeocode({ lat, lng }, api!),
    enabled: !!api && !isNaN(lat) && !isNaN(lng),
    staleTime: Infinity, // geocoding results don't go stale
  });
}
