import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { APIProvider, Map } from "@vis.gl/react-google-maps";
import { Box } from "@mui/material";
import type { RestaurantSummary } from "@nearbite/shared";
import { useSearch } from "../../hooks/useSearch";
import { useIsFavorite } from "../../hooks/useFavorites";
import { useMapConfigStore } from "../../stores/mapConfig";
import MapHeader from "./components/MapHeader";
import LoadingOverlay from "./components/LoadingOverlay";
import { RestaurantPopoverInfo } from "./components/RestaurantPopoverInfo";
import { MapSearchResults } from "./components/MapSearchResults";
import { MapSearchCenter } from "./components/MapSearchCenter";
import { useToggleFavorites } from "../../stores/favoritesProvider";
import { MapCenterController } from "./components/MapCenterController";

const MAP_ID = "nearbite-map";

export default function MapPage() {
  const navigate = useNavigate();

  const toggleFavoritesDialog = useToggleFavorites();

  const center = useMapConfigStore((s) => s.center);
  const setCenter = useMapConfigStore((s) => s.setCenter);
  const minRatingFilter = useMapConfigStore((s) => s.minRatingFilter);
  const showRadius = useMapConfigStore((s) => s.showRadius);

  const [selectedRestaurant, setSelectedRestaurant] =
    useState<RestaurantSummary | null>(null);

  const isSelectedRestaurantFavorite = useIsFavorite(selectedRestaurant?.id);

  const { data: searchResult, isFetching } = useSearch({
    latitude: center.latitude,
    longitude: center.longitude,
    minRating: minRatingFilter > 0 ? minRatingFilter : undefined,
  });

  const results = searchResult?.results ?? [];

  const handleMapClick = useCallback(
    (ev: {
      detail?: {
        latLng?: { lat: number; lng: number } | null;
        placeId?: string | null;
      };
    }) => {
      if (ev.detail?.placeId) {
        return;
      }

      const pos = ev.detail?.latLng;
      if (pos) {
        setCenter({ latitude: pos.lat, longitude: pos.lng });
        setSelectedRestaurant(null);
      }
    },
    [],
  );

  const goToRestaurantDetails = (restaurant: RestaurantSummary) => {
    navigate(`/restaurant/${restaurant.id}`);
  };

  const removeSelectedRestaurant = () => {
    setSelectedRestaurant(null);
  };

  return (
    <Box sx={{ position: "relative", height: "100vh", width: "100%" }}>
      <LoadingOverlay visible={isFetching} />

      <MapHeader />

      <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
        <Map
          id={MAP_ID}
          mapId={MAP_ID}
          defaultCenter={{
            lat: center.latitude,
            lng: center.longitude,
          }}
          defaultZoom={14}
          gestureHandling="greedy"
          disableDefaultUI={false}
          mapTypeControl={false}
          onClick={handleMapClick}
          reuseMaps={true}
          style={{ width: "100%", height: "100%" }}
        >
          <MapCenterController center={center} mapId={MAP_ID} />

          <MapSearchCenter
            center={center}
            radius={searchResult?.radiusFromCenter ?? 0}
            showRadius={showRadius && !!searchResult?.radiusFromCenter}
          />

          <MapSearchResults
            searchResults={results}
            onRestaurantSelect={setSelectedRestaurant}
          />

          {selectedRestaurant ? (
            <RestaurantPopoverInfo
              restaurant={selectedRestaurant}
              isFavorite={isSelectedRestaurantFavorite}
              onClose={removeSelectedRestaurant}
              onViewDetails={goToRestaurantDetails}
              onToggleFavorite={toggleFavoritesDialog}
            />
          ) : null}
        </Map>
      </APIProvider>
    </Box>
  );
}
