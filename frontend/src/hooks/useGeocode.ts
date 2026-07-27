import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { GeocodeResponse } from "@nearbite/shared";
import { useApi } from "./useApi";
import { reverseGeocode } from "../api/geocode";
import { useSnackbar } from "../stores/snackbarProvider";

export function useGeocode(latitude: number, longitude: number) {
  const api = useApi();
  const { showSnackbar } = useSnackbar();

  const query = useQuery<GeocodeResponse>({
    queryKey: ["geocode", latitude, longitude] as const,
    queryFn: () => reverseGeocode({ latitude, longitude }, api!),
    enabled: !!api && !isNaN(latitude) && !isNaN(longitude),
    staleTime: Infinity, // geocoding results don't go stale
  });

  useEffect(() => {
    if (query.isError) {
      showSnackbar("Failed to resolve location", "error");
    }
  }, [query.isError, showSnackbar]);

  return query;
}
