import { useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";

interface MapCenterControllerProps {
  center: { latitude: number; longitude: number };
  mapId: string;
}

export function MapCenterController({
  center,
  mapId,
}: MapCenterControllerProps) {
  const map = useMap(mapId);

  useEffect(() => {
    if (!map) {
      return;
    }

    map.panTo({ lat: center.latitude, lng: center.longitude });
  }, [map, center.latitude, center.longitude]);

  return null;
}
