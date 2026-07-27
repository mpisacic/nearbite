import { createContext, ReactNode, useContext, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from "@mui/material";
import { RestaurantDetail, RestaurantSummary } from "@nearbite/shared";
import {
  getFavoriteByRestaurantId,
  useAddFavorite,
  useFavorites,
  useIsFavorite,
  useRemoveFavorite,
} from "../hooks/useFavorites";
import { useQueryClient } from "@tanstack/react-query";
import { useSnackbar } from "./snackbarProvider";

interface FavoriteDialogProps {
  isVisible: boolean;
  restaurantName: string;
  isFavorite: boolean;
  onAdd: (comment: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

function FavoriteDialog({
  isVisible,
  restaurantName,
  isFavorite,
  onAdd,
  onRemove,
  onClose,
}: FavoriteDialogProps) {
  const [comment, setComment] = useState("");

  const handleAdd = () => {
    onAdd(comment);
    setComment("");
  };

  const handleRemove = () => {
    onRemove();
  };

  return (
    <Dialog open={isVisible} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isFavorite
          ? `Remove "${restaurantName}" from favorites?`
          : `Add "${restaurantName}" to favorites`}
      </DialogTitle>
      <DialogContent>
        {!isFavorite && (
          <TextField
            autoFocus
            label="Comment (optional, max 500 characters)"
            multiline
            rows={3}
            fullWidth
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            inputProps={{ maxLength: 500 }}
            helperText={`${comment.length}/500`}
            sx={{ mt: 1 }}
          />
        )}
        {isFavorite && (
          <p>
            Are you sure you want to remove this restaurant from your favorites?
          </p>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        {isFavorite ? (
          <Button onClick={handleRemove} color="error" variant="contained">
            Remove
          </Button>
        ) : (
          <Button onClick={handleAdd} variant="contained">
            Add to Favorites
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

interface FavoritesContext {
  toggleFavoriteDialog: (
    restaurant: RestaurantSummary | RestaurantDetail,
  ) => void;
}

const noop = () => {};

const favoritesContext = createContext<FavoritesContext>({
  toggleFavoriteDialog: noop,
});

interface FavoritesProviderProps {
  children: ReactNode;
}

export function FavoritesProvider({ children }: FavoritesProviderProps) {
  const queryClient = useQueryClient();

  const [targetRestaurant, setTargetRestaurant] = useState<
    RestaurantDetail | RestaurantSummary | null
  >(null);

  const { showSnackbar } = useSnackbar();

  const isTargetRestaurantFavorite = useIsFavorite(targetRestaurant?.id);

  useFavorites();

  const addMutation = useAddFavorite();
  const removeMutation = useRemoveFavorite();

  const toggleFavoriteDialog = (
    restaurant: RestaurantSummary | RestaurantDetail,
  ) => {
    setTargetRestaurant(restaurant);
  };

  const addRestaurantToFavorites = async (comment: string) => {
    if (!targetRestaurant) {
      return;
    }

    try {
      await addMutation.mutateAsync({
        restaurantId: targetRestaurant.id,
        name: targetRestaurant.name,
        comment,
      });
      showSnackbar(`Added "${targetRestaurant.name}" to favorites`, "success");
    } catch {
      showSnackbar(
        `Failed to add "${targetRestaurant.name}" to favorites`,
        "error",
      );
    }

    setTargetRestaurant(null);
  };

  const removeRestaurantFromFavorites = async () => {
    if (!targetRestaurant) {
      return;
    }

    const favorite = getFavoriteByRestaurantId(
      queryClient,
      targetRestaurant.id,
    );
    if (favorite) {
      try {
        await removeMutation.mutateAsync(favorite.id);
        showSnackbar(
          `Removed "${targetRestaurant.name}" from favorites`,
          "success",
        );
      } catch {
        showSnackbar(
          `Failed to remove "${targetRestaurant.name}" from favorites`,
          "error",
        );
      }
      setTargetRestaurant(null);
    }
  };

  return (
    <favoritesContext.Provider value={{ toggleFavoriteDialog }}>
      {targetRestaurant !== null ? (
        <FavoriteDialog
          isVisible={true}
          restaurantName={targetRestaurant!.name}
          isFavorite={isTargetRestaurantFavorite}
          onClose={() => {
            setTargetRestaurant(null);
          }}
          onAdd={addRestaurantToFavorites}
          onRemove={removeRestaurantFromFavorites}
        />
      ) : null}
      {children}
    </favoritesContext.Provider>
  );
}

export function useToggleFavorites() {
  const context = useContext(favoritesContext);

  if (!context) {
    throw Error("FavoritesProvider not found in tree.");
  }

  return context.toggleFavoriteDialog;
}
