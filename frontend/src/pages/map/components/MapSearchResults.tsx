import { AdvancedMarker, Pin } from "@vis.gl/react-google-maps";
import { useIsFavorite } from "../../../hooks/useFavorites";
import { RestaurantSummary } from "@nearbite/shared";

interface SearchResultMarkerProps {
  restaurant: RestaurantSummary;
  onSelect: (restaurant: RestaurantSummary) => void;
}

function SearchResultMarker({ restaurant, onSelect }: SearchResultMarkerProps) {
  const isFav = useIsFavorite(restaurant.id);

  return (
    <AdvancedMarker
      position={{
        lat: restaurant.latitude,
        lng: restaurant.longitude,
      }}
      onClick={() => onSelect(restaurant)}
    >
      <Pin
        background={isFav ? "#E91E63" : "#F39C12"}
        borderColor={isFav ? "#AD1457" : "#D68910"}
        glyphColor="#FFFFFF"
        glyph={isFav ? "❤" : undefined}
      />
    </AdvancedMarker>
  );
}

interface MapSearchResultsProps {
  searchResults: RestaurantSummary[];
  onRestaurantSelect: (restaurant: RestaurantSummary) => void;
}

export function MapSearchResults({
  searchResults,
  onRestaurantSelect,
}: MapSearchResultsProps) {
  return (
    <>
      {searchResults.map((restaurant) => (
        <SearchResultMarker
          key={restaurant.id}
          restaurant={restaurant}
          onSelect={onRestaurantSelect}
        />
      ))}
    </>
  );
}
