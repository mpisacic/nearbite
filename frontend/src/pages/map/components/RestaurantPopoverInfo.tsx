import { Box, Button, Typography } from "@mui/material";
import { RestaurantSummary } from "@nearbite/shared";
import { InfoWindow } from "@vis.gl/react-google-maps";
import { FavoriteBorderOutlined, FavoriteOutlined } from "@mui/icons-material";
import { useFavoriteComment, useIsFavorite } from "../../../hooks/useFavorites";

const COMMENT_TRUNCATE_LENGTH = 100;

interface RestaurantPopoverInfoProps {
  restaurant: RestaurantSummary;
  onClose: () => void;
  onViewDetails: (restaurant: RestaurantSummary) => void;
  onToggleFavorite: (restaurant: RestaurantSummary) => void;
}

export function RestaurantPopoverInfo({
  restaurant,
  onClose,
  onViewDetails,
  onToggleFavorite,
}: RestaurantPopoverInfoProps) {
  const isFavorite = useIsFavorite(restaurant.id);
  const favoriteComment = useFavoriteComment(restaurant.id);

  const getTruncatedComment = () => {
    if (!favoriteComment) {
      return "";
    }

    if (favoriteComment.length > COMMENT_TRUNCATE_LENGTH) {
      return `${favoriteComment.slice(0, COMMENT_TRUNCATE_LENGTH)}…`;
    }

    return favoriteComment;
  };

  return (
    <InfoWindow
      position={{ lat: restaurant.latitude, lng: restaurant.longitude }}
      onClose={onClose}
    >
      <Box sx={{ minWidth: 220 }}>
        <Typography variant="subtitle1" fontWeight="bold">
          {restaurant.name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {restaurant.address}
        </Typography>
        <Typography variant="body2">
          Rating: {restaurant.rating.toFixed(1)} ★{restaurant.isOpen ? " · Open" : " · Closed"}
        </Typography>
        <Typography variant="body2">
          {restaurant.distance < 1000
            ? `${Math.round(restaurant.distance)} m`
            : `${(restaurant.distance / 1000).toFixed(1)} km`}{" "}
          away
        </Typography>
        {isFavorite && favoriteComment && (
          <Typography variant="caption" color="text.secondary" display="block">
            {getTruncatedComment()}
          </Typography>
        )}
        <Box sx={{ mt: 1, display: "flex", gap: 1 }}>
          <Button variant="contained" size="small" onClick={() => onViewDetails(restaurant)}>
            View Details
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={isFavorite ? <FavoriteOutlined /> : <FavoriteBorderOutlined />}
            onClick={() => onToggleFavorite(restaurant)}
          >
            {isFavorite ? "Remove" : "Save"}
          </Button>
        </Box>
      </Box>
    </InfoWindow>
  );
}
