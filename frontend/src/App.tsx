import { Routes, Route } from "react-router-dom";
import MapPage from "./pages/map";
import RestaurantPage from "./pages/details";
import { MapConfigGate } from "./stores/mapConfig";

export default function App() {
  return (
    <MapConfigGate>
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/restaurant/:id" element={<RestaurantPage />} />
      </Routes>
    </MapConfigGate>
  );
}
