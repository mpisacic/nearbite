import {
  Box,
  Slider,
  Typography,
  Paper,
  Switch,
  Divider,
  Stack,
} from "@mui/material";
import { LocationInfo } from "./LocationInfo";
import { useMapConfigStore } from "../../../stores/mapConfig";

export default function MapHeader() {
  const minRating = useMapConfigStore((s) => s.minRating);
  const showRadius = useMapConfigStore((s) => s.showRadius);
  const setMinRating = useMapConfigStore((s) => s.setMinRating);
  const setMinRatingFilter = useMapConfigStore((s) => s.setMinRatingFilter);
  const setShowRadius = useMapConfigStore((s) => s.setShowRadius);

  return (
    <Paper
      sx={{
        position: "absolute",
        top: 16,
        left: 16,
        paddingLeft: 2.5,
        paddingRight: 4,
        paddingY: 0.5,
        borderRadius: 3,
        borderBottom: "4px solid #F39C12",
        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        backgroundColor: "#F8F9FA",
        display: "flex",
        alignItems: "center",
        gap: 2,
        zIndex: 10,
      }}
    >
      <Box
        component="img"
        src="/logo.png"
        alt="NearBite"
        sx={{ height: 60, borderRadius: 1.5, flexShrink: 0 }}
      />

      <Divider orientation="vertical" flexItem />

      <LocationInfo />

      <Divider orientation="vertical" flexItem />

      <Stack width={250} gap={1.5} alignItems="center">
        <Typography
          variant="caption"
          fontWeight={600}
          color="text.secondary"
          textTransform="uppercase"
          letterSpacing={0.5}
          alignSelf="start"
        >
          ⭐ Min rating · {minRating.toFixed(1)}
        </Typography>
        <Slider
          style={{ width: "90%" }}
          value={minRating}
          onChange={(_, value) => setMinRating(value as number)}
          onChangeCommitted={() => setMinRatingFilter(minRating)}
          min={0}
          max={5}
          step={0.5}
          valueLabelDisplay="auto"
          size="small"
          sx={{ py: 0, mt: 0.5 }}
        />
      </Stack>

      <Divider orientation="vertical" flexItem />

      <Stack>
        <Typography
          variant="caption"
          fontWeight={600}
          color="text.secondary"
          textTransform="uppercase"
          letterSpacing={0.5}
        >
          🔍 Show Search radius
        </Typography>
        <Switch
          checked={showRadius}
          onChange={(e) => setShowRadius(e.target.checked)}
          size="small"
        />
      </Stack>
    </Paper>
  );
}
