import express from "express";
import cors from "cors";
import { config } from "./config";
import { authMiddleware } from "./middleware/auth";
import { rateLimiter } from "./middleware/rateLimiter";
import searchRouter from "./routes/search";
import restaurantsRouter from "./routes/restaurants";
import favoritesRouter from "./routes/favorites";
import geocodeRouter from "./routes/geocode";

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (server-to-server, curl, etc.)
        if (!origin) return callback(null, true);
        if (config.allowedCorsUrls.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
    }),
  );

  // Health check — no auth required
  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Protected routes
  app.use("/api/v1", authMiddleware, rateLimiter);
  app.use("/api/v1/search", searchRouter);
  app.use("/api/v1/restaurants", restaurantsRouter);
  app.use("/api/v1/favorites", favoritesRouter);
  app.use("/api/v1/geocode", geocodeRouter);

  // Error middleware — safety net for unexpected errors
  app.use(
    (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error("Unhandled error:", err);
      res.status(500).json({ error: "Internal server error" });
    },
  );

  return app;
}
