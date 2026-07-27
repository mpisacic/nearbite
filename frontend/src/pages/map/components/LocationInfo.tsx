import { Box, Typography } from "@mui/material";
import { useGeocode } from "../../../hooks/useGeocode";
import { useMapConfigStore } from "../../../stores/mapConfig";

const UNRESOLVED_LOCATION_TEXT = "No location info";

export function LocationInfo() {
  const { latitude, longitude } = useMapConfigStore((store) => store.center);
  const { data: geocodeData } = useGeocode(latitude, longitude);
  const locationName = geocodeData?.name ?? UNRESOLVED_LOCATION_TEXT;

  return (
    <Typography
      variant="caption"
      color="text.secondary"
      noWrap
      sx={{ maxWidth: 260 }}
    >
      📍{" "}
      <Box component="span" fontWeight={600} fontSize={14} color="text.primary">
        {locationName}
      </Box>{" "}
      <Box component="span" sx={{ opacity: 0.65 }} fontSize={10}>
        ({latitude.toFixed(4)}, {longitude.toFixed(4)})
      </Box>
    </Typography>
  );
}
