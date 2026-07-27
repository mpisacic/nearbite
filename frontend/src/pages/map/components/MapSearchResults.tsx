import { AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import { getFavoriteByRestaurantId } from "../../../hooks/useFavorites";
import { RestaurantSummary } from "@nearbite/shared";
import { useQueryClient } from "@tanstack/react-query";

interface MapSearchResultsProps {
  searchResults: RestaurantSummary[];
  onRestaurantSelect: (restaurant: RestaurantSummary) => void;
}

export function MapSearchResults({
  searchResults,
  onRestaurantSelect,
}: MapSearchResultsProps) {
  const queryClient = useQueryClient();

  return (
    <>
      {searchResults.map((restaurant) => {
        const isFav = !!getFavoriteByRestaurantId(queryClient, restaurant.id);
        return (
          <AdvancedMarker
            key={restaurant.id}
            position={{
              lat: restaurant.latitude,
              lng: restaurant.longitude,
            }}
            onClick={() => onRestaurantSelect(restaurant)}
          >
            <Pin
              background={isFav ? "#E91E63" : "#F39C12"}
              borderColor={isFav ? "#AD1457" : "#D68910"}
              glyphColor="#FFFFFF"
              glyph={isFav ? "❤" : undefined}
            />
          </AdvancedMarker>
        );
      })}
    </>
  );
}
