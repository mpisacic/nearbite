import { AdvancedMarker, Circle } from "@vis.gl/react-google-maps";

interface MapSearchCenterProps {
  center: { latitude: number; longitude: number };
  radius: number;
  showRadius: boolean;
}

export function MapSearchCenter({
  center,
  radius,
  showRadius,
}: MapSearchCenterProps) {
  const position = { lat: center.latitude, lng: center.longitude };

  return (
    <>
      {showRadius ? (
        <Circle
          center={position}
          radius={radius}
          fillColor="#F39C12"
          fillOpacity={0.08}
          strokeColor="#F39C12"
          strokeOpacity={0.6}
          strokeWeight={2}
          clickable={false}
        />
      ) : null}

      <AdvancedMarker position={position} zIndex={1000}>
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: "50%",
            backgroundColor: "#4285F4",
            border: "2px solid #FFFFFF",
            boxShadow: "0 0 4px rgba(0,0,0,0.4)",
          }}
        />
      </AdvancedMarker>
    </>
  );
}
