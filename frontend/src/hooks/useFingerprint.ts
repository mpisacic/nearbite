import { useQuery } from "@tanstack/react-query";
import FingerprintJS from "@fingerprintjs/fingerprintjs";

export function useFingerprint() {
  return useQuery({
    queryKey: ["fingerprint"] as const,
    queryFn: async () => {
      const fp = await FingerprintJS.load();
      const result = await fp.get();
      return result.visitorId;
    },
    staleTime: Infinity,
  });
}
