import { z } from "zod";

/**
 * Geographic coordinates. Range checks matter: without them out-of-range
 * values are forwarded to Google and billed as a failed upstream call.
 */
export const coordinatesSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});

export const searchQuerySchema = coordinatesSchema.extend({
  minRating: z.coerce.number().min(0).max(5).optional(),
});

export const geocodeQuerySchema = coordinatesSchema;

export const restaurantQuerySchema = z.object({
  id: z.string().min(1, "'id' query param is required"),
});

export const createFavoriteSchema = z.object({
  restaurantId: z.string().min(1).max(255),
  name: z.string().min(1).max(255),
  comment: z.string().min(1).max(500),
});

export const favoriteIdParamSchema = z.object({
  id: z.uuid(),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;
export type GeocodeQuery = z.infer<typeof geocodeQuerySchema>;
export type RestaurantQuery = z.infer<typeof restaurantQuerySchema>;
export type CreateFavoriteBody = z.infer<typeof createFavoriteSchema>;
export type FavoriteIdParam = z.infer<typeof favoriteIdParamSchema>;
