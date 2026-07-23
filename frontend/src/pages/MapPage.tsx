import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
} from "@vis.gl/react-google-maps";
import {
  Box,
  Slider,
  Typography,
  Paper,
  Pagination,
  CircularProgress,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import type { RestaurantSummary, FavoriteResponse } from "@nearbite/shared";
import { searchRestaurants } from "../api/search";
import {
  useFavorites,
  useAddFavorite,
  useRemoveFavorite,
  getFavoriteByRestaurantId,
} from "../hooks/useFavorites";
import FavoriteDialog from "../components/FavoriteDialog";

const ZAGREB_CITY_CENTER = { lat: 45.8131, lng: 15.9772 };
const MAP_ID = "nearbite-map";

export default function MapPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Favorites via TanStack Query
  useFavorites(); // auto-fetches on mount, keeps cache warm
  const addMutation = useAddFavorite();
  const removeMutation = useRemoveFavorite();

  const [center, setCenter] = useState(ZAGREB_CITY_CENTER);
  const [results, setResults] = useState<RestaurantSummary[]>([]);
  const [minRating, setMinRating] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<RestaurantSummary | null>(null);
  const [favDialog, setFavDialog] = useState<{
    restaurant: RestaurantSummary;
    existing: FavoriteResponse | undefined;
  } | null>(null);

  const doSearch = useCallback(
    async (lat: number, lng: number, p = 1) => {
      setLoading(true);
      try {
        const res = await searchRestaurants({
          lat,
          lng,
          minRating: minRating > 0 ? minRating : undefined,
          page: p,
          pageSize: 20,
        });
        setResults(res.data);
        setTotalPages(res.pagination.totalPages);
        setPage(p);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setLoading(false);
      }
    },
    [minRating],
  );

  // Initial search on mount
  useEffect(() => {
    doSearch(center.lat, center.lng, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMapClick = useCallback(
    (ev: { detail?: { latLng?: { lat: number; lng: number } | null; placeId?: string | null } }) => {
      if (ev.detail?.placeId) return;
      const pos = ev.detail?.latLng;
      if (pos) {
        setCenter({ lat: pos.lat, lng: pos.lng });
        setSelected(null);
        doSearch(pos.lat, pos.lng, 1);
      }
    },
    [doSearch],
  );

  const handleRatingChange = (_: Event, value: number | number[]) => {
    setMinRating(value as number);
  };

  const handleRatingCommitted = () => {
    doSearch(center.lat, center.lng, 1);
  };

  const handlePageChange = (_: React.ChangeEvent<unknown>, p: number) => {
    doSearch(center.lat, center.lng, p);
  };

  const handleToggleFavorite = (restaurant: RestaurantSummary) => {
    const existing = getFavoriteByRestaurantId(queryClient, restaurant.id);
    if (existing) {
      removeMutation.mutate(existing.id);
    } else {
      setFavDialog({ restaurant, existing: undefined });
    }
  };

  const handleFavAdd = async (comment: string) => {
    if (!favDialog) return;
    await addMutation.mutateAsync({
      restaurantId: favDialog.restaurant.id,
      name: favDialog.restaurant.name,
      comment,
    });
    setFavDialog(null);
  };

  const handleFavRemove = async () => {
    if (!favDialog?.existing) return;
    await removeMutation.mutateAsync(favDialog.existing.id);
    setFavDialog(null);
  };

  return (
    <Box sx={{ position: "relative", height: "100vh", width: "100%" }}>
      <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
        <Map
          id={MAP_ID}
          mapId={MAP_ID}
          defaultCenter={ZAGREB_CITY_CENTER}
          center={center}
          defaultZoom={14}
          gestureHandling="greedy"
          disableDefaultUI={false}
          onClick={handleMapClick}
          style={{ width: "100%", height: "100%" }}
        >
          {results.map((r) => {
            const isFav = !!getFavoriteByRestaurantId(queryClient, r.id);
            return (
              <AdvancedMarker
                key={r.id}
                position={{ lat: r.lat, lng: r.lng }}
                onClick={() => setSelected(r)}
              >
                <Pin background={isFav ? "#e91e63" : undefined} />
              </AdvancedMarker>
            );
          })}

          {selected && (
            <InfoWindow
              position={{ lat: selected.lat, lng: selected.lng }}
              onClose={() => setSelected(null)}
            >
              <Box sx={{ minWidth: 220 }}>
                <Typography variant="subtitle1" fontWeight="bold">
                  {selected.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {selected.address}
                </Typography>
                <Typography variant="body2">
                  Rating: {selected.rating.toFixed(1)} ★
                  {selected.isOpen ? " · Open" : " · Closed"}
                </Typography>
                <Typography variant="body2">
                  {selected.distance < 1000
                    ? `${Math.round(selected.distance)} m`
                    : `${(selected.distance / 1000).toFixed(1)} km`}{" "}
                  away
                </Typography>
                <Box sx={{ mt: 1, display: "flex", gap: 1 }}>
                  <button
                    onClick={() => navigate(`/restaurant/${selected.id}`)}
                    style={{ cursor: "pointer" }}
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleToggleFavorite(selected)}
                    style={{ cursor: "pointer" }}
                  >
                    {getFavoriteByRestaurantId(queryClient, selected.id)
                      ? "♥ Remove"
                      : "♡ Save"}
                  </button>
                </Box>
              </Box>
            </InfoWindow>
          )}
        </Map>
      </APIProvider>

      {/* Controls overlay */}
      <Paper
        sx={{
          position: "absolute",
          top: 16,
          left: 16,
          p: 2,
          minWidth: 220,
          zIndex: 10,
        }}
      >
        <Typography variant="body2" gutterBottom>
          Min rating: {minRating.toFixed(1)}
        </Typography>
        <Slider
          value={minRating}
          onChange={handleRatingChange}
          onChangeCommitted={handleRatingCommitted}
          min={0}
          max={5}
          step={0.5}
          valueLabelDisplay="auto"
        />
        {loading && <CircularProgress size={20} sx={{ ml: 1 }} />}
        {totalPages > 1 && (
          <Pagination
            count={totalPages}
            page={page}
            onChange={handlePageChange}
            size="small"
            sx={{ mt: 1 }}
          />
        )}
      </Paper>

      {/* Favorite dialog */}
      {favDialog && (
        <FavoriteDialog
          open
          restaurantName={favDialog.restaurant.name}
          isFavorited={!!favDialog.existing}
          onAdd={handleFavAdd}
          onRemove={handleFavRemove}
          onClose={() => setFavDialog(null)}
        />
      )}
    </Box>
  );
}
