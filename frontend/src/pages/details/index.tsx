import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Chip,
  CircularProgress,
  Button,
  Paper,
  Grid2,
  Link,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useRestaurant } from "../../hooks/useRestaurant";
import { useIsFavorite, useFavoriteComment } from "../../hooks/useFavorites";
import { useToggleFavorites } from "../../stores/favoritesProvider";

export default function RestaurantPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const toggleFavoriteDialog = useToggleFavorites();

  // Data fetching via TanStack Query
  const { data: restaurant, isLoading, isError, error } = useRestaurant(id);

  const isFavorited = useIsFavorite(id);
  const favoriteComment = useFavoriteComment(id);

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !restaurant) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography color="error">{error?.message ?? "Restaurant not found"}</Typography>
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
          variant="outlined"
          color={isFavorited ? "error" : "primary"}
          onClick={() => toggleFavoriteDialog(restaurant)}
        >
          {isFavorited ? "♥ Remove from Favorites" : "♡ Add to Favorites"}
        </Button>
      </Box>

      {/* Favorite comment */}
      {isFavorited && favoriteComment && (
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
          {favoriteComment}
        </Typography>
      )}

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
      <Grid2 container spacing={2} sx={{ mb: 3 }}>
        <Grid2 size={{ xs: 12, sm: 6 }}>
          <Typography variant="subtitle2" color="text.secondary">
            Address
          </Typography>
          <Typography>{restaurant.address}</Typography>
        </Grid2>

        {restaurant.phoneNumber && (
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Phone
            </Typography>
            <Typography>{restaurant.phoneNumber}</Typography>
          </Grid2>
        )}

        {restaurant.website && (
          <Grid2 size={{ xs: 12, sm: 6 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Website
            </Typography>
            <Link href={restaurant.website} target="_blank" rel="noopener">
              {restaurant.website}
            </Link>
          </Grid2>
        )}
      </Grid2>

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
    </Box>
  );
}
