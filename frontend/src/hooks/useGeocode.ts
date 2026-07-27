import { useQuery } from "@tanstack/react-query";
import type { GeocodeResponse } from "@nearbite/shared";
import { useApi } from "./useApi";
import { reverseGeocode } from "../api/geocode";

export function useGeocode(latitude: number, longitude: number) {
  const api = useApi();

  return useQuery<GeocodeResponse>({
    queryKey: ["geocode", latitude, longitude] as const,
    queryFn: () => reverseGeocode({ latitude, longitude }, api!),
    enabled: !!api && !isNaN(latitude) && !isNaN(longitude),
    staleTime: Infinity, // geocoding results don't go stale
  });
}
