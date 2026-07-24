import {
  Box,
  Slider,
  Typography,
  Paper,
  Switch,
  Divider,
  Stack,
} from "@mui/material";

interface MapHeaderProps {
  locationName: string;
  lat: number;
  lng: number;
  minRating: number;
  onRatingChange: (_: Event, value: number | number[]) => void;
  onRatingCommitted: () => void;
  showRadius: boolean;
  onShowRadiusChange: (v: boolean) => void;
  lockMap: boolean;
  onLockMapChange: (v: boolean) => void;
}

export default function MapHeader({
  locationName,
  lat,
  lng,
  minRating,
  onRatingChange,
  onRatingCommitted,
  showRadius,
  onShowRadiusChange,
  lockMap,
  onLockMapChange,
}: MapHeaderProps) {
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

      {locationName && (
        <>
          <Divider orientation="vertical" flexItem />
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ maxWidth: 260 }}
          >
            📍{" "}
            <Box
              component="span"
              fontWeight={600}
              fontSize={14}
              color="text.primary"
            >
              {locationName}
            </Box>{" "}
            <Box component="span" sx={{ opacity: 0.65 }} fontSize={10}>
              ({lat.toFixed(4)}, {lng.toFixed(4)})
            </Box>
          </Typography>
        </>
      )}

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
          onChange={onRatingChange}
          onChangeCommitted={onRatingCommitted}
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
          🔍 Search radius
        </Typography>
        <Switch
          checked={showRadius}
          onChange={(e) => onShowRadiusChange(e.target.checked)}
          size="small"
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
          📍 Lock map
        </Typography>
        <Switch
          checked={lockMap}
          onChange={(e) => onLockMapChange(e.target.checked)}
          size="small"
        />
      </Stack>
    </Paper>
  );
}
