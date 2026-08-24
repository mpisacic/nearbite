import express from "express";
import helmet from "helmet";
import { AppDependencies } from "./container";
import { corsMiddleware } from "./middleware/cors";
import { authMiddleware } from "./middleware/auth";
import { createCachingMiddleware } from "./middleware/caching";
import { errorMiddleware } from "./middleware/error";
import { requestContext, attachUserToContext } from "./middleware/request-context";
import { createUpstreamRateLimiter } from "./middleware/rate-limit";
import { createSearchRouter } from "./routes/search";
import { createRestaurantRouter } from "./routes/restaurant";
import { createFavoritesRouter } from "./routes/favorites";
import { createGeocodeRouter } from "./routes/geocode";
import docsRouter from "./routes/docs";

export interface AppOptions {
  /** Requests per user per minute against the Google-backed routes. */
  upstreamRateLimit?: number;
}

export function createApp(deps: AppDependencies, options: AppOptions = {}) {
  const app = express();

  // Correlation first, so even rejected requests are traceable.
  app.use(requestContext);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          // Swagger UI ships inline styles and scripts.
          "script-src": ["'self'", "'unsafe-inline'"],
          "style-src": ["'self'", "'unsafe-inline'"],
          "img-src": ["'self'", "data:", "validator.swagger.io"],
        },
      },
    }),
  );

  app.use(express.json({ limit: "100kb" }));
  app.use(corsMiddleware);

  // Health check — no auth required
  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // API docs — no auth required, so must be mounted before the auth middleware
  app.use("/api/v1", docsRouter);

  // Protected routes
  app.use("/api/v1", authMiddleware, attachUserToContext, createCachingMiddleware(deps.cache));

  // Only the Google-proxying routes are rate limited; favorites hit our own database.
  const upstreamLimiter = createUpstreamRateLimiter(options.upstreamRateLimit);

  app.use("/api/v1/search", upstreamLimiter, createSearchRouter(deps.searchService));
  app.use("/api/v1/restaurant", upstreamLimiter, createRestaurantRouter(deps.restaurantService));
  app.use("/api/v1/geocode", upstreamLimiter, createGeocodeRouter(deps.geocodeService));
  app.use("/api/v1/favorites", createFavoritesRouter(deps.favoritesService));

  // Error middleware — catches anything an `asyncHandler` forwards
  app.use(errorMiddleware);

  return app;
}
