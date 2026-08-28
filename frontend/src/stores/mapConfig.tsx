import { createContext, useContext, useRef, type ReactNode } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useStore } from "zustand";
import { useFingerprint } from "../hooks/useFingerprint";
import LoadingOverlay from "../pages/map/components/LoadingOverlay";

const ZAGREB_CITY_CENTER = { latitude: 45.8131, longitude: 15.9772 };

const DEFAULT_CONFIG_VALUES: Pick<
  MapConfigStore,
  "center" | "minRating" | "minRatingFilter" | "showRadius"
> = {
  center: ZAGREB_CITY_CENTER,
  minRating: 0,
  minRatingFilter: 0,
  showRadius: true,
};

export interface MapConfigStore {
  center: { latitude: number; longitude: number };
  minRating: number;
  minRatingFilter: number;
  showRadius: boolean;
  setCenter: (center: { latitude: number; longitude: number }) => void;
  setMinRating: (rating: number) => void;
  setMinRatingFilter: (rating: number) => void;
  setShowRadius: (show: boolean) => void;
}

type MapConfigStoreApi = ReturnType<typeof createMapConfigStore>;

function createMapConfigStore(fingerprintId: string) {
  return create<MapConfigStore>()(
    persist(
      (set) => ({
        ...DEFAULT_CONFIG_VALUES,
        setCenter: (center) => set({ center }),
        setMinRating: (minRating) => set({ minRating }),
        setMinRatingFilter: (minRatingFilter) => set({ minRatingFilter }),
        setShowRadius: (showRadius) => set({ showRadius }),
      }),
      {
        name: `nearbite-map-config-${fingerprintId}`,
        version: 1,
        migrate: (persisted) => ({
          ...(persisted as MapConfigStore),
          center: ZAGREB_CITY_CENTER,
        }),
      },
    ),
  );
}

const MapConfigContext = createContext<MapConfigStoreApi | null>(null);

interface MapConfigProviderProps {
  fingerprintId: string;
  children: ReactNode;
}

export function MapConfigProvider({ fingerprintId, children }: MapConfigProviderProps) {
  const storeRef = useRef<MapConfigStoreApi>();

  if (!storeRef.current) {
    storeRef.current = createMapConfigStore(fingerprintId);
  }

  return <MapConfigContext.Provider value={storeRef.current}>{children}</MapConfigContext.Provider>;
}

export function useMapConfigStore<TResult>(selector: (state: MapConfigStore) => TResult): TResult {
  const store = useContext(MapConfigContext);
  if (!store) {
    throw new Error("useMapConfigStore must be used within a <MapConfigProvider>");
  }
  return useStore(store, selector);
}

export function MapConfigGate({ children }: { children: ReactNode }) {
  const { data: fingerprintId } = useFingerprint();

  if (!fingerprintId) {
    return <LoadingOverlay visible />;
  }

  return <MapConfigProvider fingerprintId={fingerprintId}>{children}</MapConfigProvider>;
}
