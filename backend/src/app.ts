import express from "express";
import { corsMiddleware } from "./middleware/cors";
import { authMiddleware } from "./middleware/auth";
import { caching } from "./middleware/caching";
import { errorMiddleware } from "./middleware/error";
import searchRouter from "./routes/search";
import restaurantsRouter from "./routes/restaurant";
import favoritesRouter from "./routes/favorites";
import geocodeRouter from "./routes/geocode";
import docsRouter from "./routes/docs";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(corsMiddleware);

  // Health check — no auth required
  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // API docs — no auth required, so must be mounted before the auth middleware
  app.use("/api/v1", docsRouter);

  // Protected routes
  app.use("/api/v1", authMiddleware, caching);
  app.use("/api/v1/search", searchRouter);
  app.use("/api/v1/restaurant", restaurantsRouter);
  app.use("/api/v1/favorites", favoritesRouter);
  app.use("/api/v1/geocode", geocodeRouter);

  // Error middleware — safety net for unexpected errors
  app.use(errorMiddleware);

  return app;
}
