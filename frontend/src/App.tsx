import { Routes, Route } from "react-router-dom";
import MapPage from "./pages/MapPage";
import RestaurantPage from "./pages/RestaurantPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MapPage />} />
      <Route path="/restaurant/:id" element={<RestaurantPage />} />
    </Routes>
  );
}
