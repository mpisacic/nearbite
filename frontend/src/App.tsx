import { Routes, Route } from "react-router-dom";
import MapPage from "./pages/map";
import RestaurantPage from "./pages/details";
import { MapConfigGate } from "./stores/mapConfig";
import { FavoritesProvider } from "./stores/favoritesProvider";

export default function App() {
  return (
    <MapConfigGate>
      <FavoritesProvider>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/restaurant/:id" element={<RestaurantPage />} />
        </Routes>
      </FavoritesProvider>
    </MapConfigGate>
  );
}
