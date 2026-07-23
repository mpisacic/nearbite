import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Chip,
  CircularProgress,
  Button,
  Paper,
  Grid,
  Link,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useQueryClient } from "@tanstack/react-query";
import type { RestaurantDetail } from "@nearbite/shared";
import { getRestaurantsByIds } from "../api/restaurants";
import {
  useFavorites,
  useAddFavorite,
  useRemoveFavorite,
  getFavoriteByRestaurantId,
} from "../hooks/useFavorites";
import FavoriteDialog from "../components/FavoriteDialog";

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Favorites via TanStack Query
  useFavorites();
  const addMutation = useAddFavorite();
  const removeMutation = useRemoveFavorite();

  const [restaurant, setRestaurant] = useState<RestaurantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favDialogOpen, setFavDialogOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getRestaurantsByIds([id])
      .then((data) => {
        setRestaurant(data[0] ?? null);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  const existing = id ? getFavoriteByRestaurantId(queryClient, id) : undefined;
  const isFavorited = !!existing;

  const handleToggleFav = () => {
    if (existing) {
      removeMutation.mutate(existing.id);
    } else {
      setFavDialogOpen(true);
    }
  };

  const handleAdd = async (comment: string) => {
    if (!restaurant) return;
    await addMutation.mutateAsync({
      restaurantId: restaurant.id,
      name: restaurant.name,
      comment,
    });
    setFavDialogOpen(false);
  };

  const handleRemove = async () => {
    if (!existing) return;
    await removeMutation.mutateAsync(existing.id);
    setFavDialogOpen(false);
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !restaurant) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography color="error">{error ?? "Restaurant not found"}</Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/")}>
          Back to Map
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: "auto", p: 2 }}>
      {/* Header */}
      <Box sx={{ mb: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/")}>
          Back to Map
        </Button>
      </Box>

      {/* Images */}
      {restaurant.images.length > 0 && (
        <Paper sx={{ mb: 3, overflow: "hidden" }}>
          <Box
            component="img"
            src={restaurant.images[0]}
            alt={restaurant.name}
            sx={{ width: "100%", maxHeight: 400, objectFit: "cover" }}
          />
        </Paper>
      )}

      {/* Title & actions */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          mb: 2,
        }}
      >
        <Typography variant="h4">{restaurant.name}</Typography>
        <Button
          variant={isFavorited ? "outlined" : "contained"}
          color={isFavorited ? "error" : "primary"}
          onClick={handleToggleFav}
        >
          {isFavorited ? "♥ Remove from Favorites" : "♡ Add to Favorites"}
        </Button>
      </Box>

      {/* Rating */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" component="span">
          {restaurant.rating.toFixed(1)} ★
        </Typography>
        <Typography variant="body2" color="text.secondary" component="span" sx={{ ml: 1 }}>
          ({restaurant.userRatingCount} ratings)
        </Typography>
        <Chip
          label={restaurant.isOpen ? "Open Now" : "Closed"}
          color={restaurant.isOpen ? "success" : "default"}
          size="small"
          sx={{ ml: 2 }}
        />
      </Box>

      {/* Info grid */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6}>
          <Typography variant="subtitle2" color="text.secondary">
            Address
          </Typography>
          <Typography>{restaurant.address}</Typography>
        </Grid>

        {restaurant.phoneNumber && (
          <Grid item xs={12} sm={6}>
            <Typography variant="subtitle2" color="text.secondary">
              Phone
            </Typography>
            <Typography>{restaurant.phoneNumber}</Typography>
          </Grid>
        )}

        {restaurant.website && (
          <Grid item xs={12} sm={6}>
            <Typography variant="subtitle2" color="text.secondary">
              Website
            </Typography>
            <Link href={restaurant.website} target="_blank" rel="noopener">
              {restaurant.website}
            </Link>
          </Grid>
        )}
      </Grid>

      {/* Opening hours */}
      {restaurant.openingHours && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Opening Hours
          </Typography>
          {restaurant.openingHours.weekdayText.map((line, i) => (
            <Typography key={i} variant="body2">
              {line}
            </Typography>
          ))}
        </Paper>
      )}

      {/* Reviews */}
      {restaurant.reviews.length > 0 && (
        <Box>
          <Typography variant="h6" gutterBottom>
            Reviews
          </Typography>
          {restaurant.reviews.map((review, i) => (
            <Paper key={i} sx={{ p: 2, mb: 1 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mb: 0.5,
                }}
              >
                <Typography variant="subtitle2">{review.author}</Typography>
                <Typography variant="body2">{review.rating} ★</Typography>
              </Box>
              <Typography variant="body2">{review.text}</Typography>
              <Typography variant="caption" color="text.secondary">
                {new Date(review.time * 1000).toLocaleDateString()}
              </Typography>
            </Paper>
          ))}
        </Box>
      )}

      {/* Favorite dialog */}
      <FavoriteDialog
        open={favDialogOpen}
        restaurantName={restaurant.name}
        isFavorited={isFavorited}
        onAdd={handleAdd}
        onRemove={handleRemove}
        onClose={() => setFavDialogOpen(false)}
      />
    </Box>
  );
}
