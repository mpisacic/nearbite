import { useFingerprint } from "./useFingerprint";
import { createApiClient } from "../api/client";
import type { ApiClient } from "../api/client";

export function useApi(): ApiClient | null {
  const { data: token } = useFingerprint();

  if (!token) return null;

  return createApiClient(token);
}
