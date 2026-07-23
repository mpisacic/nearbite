import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
} from "@mui/material";

interface FavoriteDialogProps {
  open: boolean;
  restaurantName: string;
  isFavorited: boolean;
  onAdd: (comment: string) => void;
  onRemove: () => void;
  onClose: () => void;
}

export default function FavoriteDialog({
  open,
  restaurantName,
  isFavorited,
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
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {isFavorited
          ? `Remove "${restaurantName}" from favorites?`
          : `Add "${restaurantName}" to favorites`}
      </DialogTitle>
      <DialogContent>
        {!isFavorited && (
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
        {isFavorited && (
          <p>Are you sure you want to remove this restaurant from your favorites?</p>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        {isFavorited ? (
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
