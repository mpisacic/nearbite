import { OpenAPIV3 } from "openapi-types";

/**
 * Reusable schema components. These mirror the interfaces exported from
 * `@nearbite/shared` — when a shared type changes, update its schema here too.
 */
export const schemas: Record<string, OpenAPIV3.SchemaObject> = {
  Error: {
    type: "object",
    required: ["error"],
    properties: {
      error: {
        type: "string",
        description: "Human-readable description of what went wrong",
        example: "latitude: Too small: expected number to be >=-90",
      },
      requestId: {
        type: "string",
        description:
          "Correlation id for this request, also returned in the `X-Request-Id` header. " +
          "Present on unexpected (5xx) errors; quote it when reporting a problem.",
        example: "6f1c2a3e-9b4d-4f21-8a77-2c0e5d9b1a44",
      },
    },
  },

  RestaurantSummary: {
    type: "object",
    required: ["id", "name", "address", "latitude", "longitude", "rating", "isOpen", "distance"],
    properties: {
      id: {
        type: "string",
        description: "Google Place ID",
        example: "ChIJN1t_tDeuEmsRUsoyG83frY4",
      },
      name: { type: "string", example: "Bistro Centar" },
      address: { type: "string", example: "Trg bana Josipa Jelačića 1, Zagreb" },
      latitude: { type: "number", format: "double", example: 45.8131 },
      longitude: { type: "number", format: "double", example: 15.9772 },
      rating: {
        type: "number",
        format: "float",
        minimum: 0,
        maximum: 5,
        example: 4.5,
      },
      isOpen: {
        type: "boolean",
        description: "Whether the restaurant is open at request time",
        example: true,
      },
      distance: {
        type: "integer",
        description: "Straight-line (haversine) distance from the search point, in meters",
        example: 320,
      },
    },
  },

  SearchResponse: {
    type: "object",
    required: ["results", "radiusFromCenter"],
    properties: {
      results: {
        type: "array",
        items: { $ref: "#/components/schemas/RestaurantSummary" },
      },
      radiusFromCenter: {
        type: "integer",
        description: "Radius in meters the search covered around the requested point",
        example: 1500,
      },
    },
  },

  OpeningHours: {
    type: "object",
    required: ["openNow", "periods", "weekdayText"],
    properties: {
      openNow: { type: "boolean", example: true },
      periods: {
        type: "array",
        description: "Weekly opening periods, as returned by the Google Places API",
        items: {
          type: "object",
          required: ["open", "close"],
          properties: {
            open: { $ref: "#/components/schemas/OpeningHoursPoint" },
            close: { $ref: "#/components/schemas/OpeningHoursPoint" },
          },
        },
      },
      weekdayText: {
        type: "array",
        description: "Localized, human-readable opening hours — one entry per weekday",
        items: { type: "string" },
        example: ["Monday: 9:00 AM – 11:00 PM", "Tuesday: 9:00 AM – 11:00 PM"],
      },
    },
  },

  OpeningHoursPoint: {
    type: "object",
    required: ["day", "hour", "minute"],
    properties: {
      day: {
        type: "integer",
        minimum: 0,
        maximum: 6,
        description: "Day of week, 0 = Sunday",
        example: 1,
      },
      hour: { type: "integer", minimum: 0, maximum: 23, example: 9 },
      minute: { type: "integer", minimum: 0, maximum: 59, example: 0 },
    },
  },

  Review: {
    type: "object",
    required: ["author", "rating", "text", "time"],
    properties: {
      author: { type: "string", example: "Ana K." },
      rating: { type: "number", format: "float", minimum: 1, maximum: 5, example: 5 },
      text: { type: "string", example: "Great pasta and friendly staff." },
      time: {
        type: "integer",
        format: "int64",
        description: "Review publish time as a Unix timestamp in seconds",
        example: 1735689600,
      },
    },
  },

  RestaurantDetail: {
    type: "object",
    required: [
      "id",
      "name",
      "address",
      "latitude",
      "longitude",
      "phoneNumber",
      "website",
      "isOpen",
      "openingHours",
      "images",
      "rating",
      "userRatingCount",
      "reviews",
    ],
    properties: {
      id: { type: "string", example: "ChIJN1t_tDeuEmsRUsoyG83frY4" },
      name: { type: "string", example: "Bistro Centar" },
      address: { type: "string", example: "Trg bana Josipa Jelačića 1, Zagreb" },
      latitude: { type: "number", format: "double", example: 45.8131 },
      longitude: { type: "number", format: "double", example: 15.9772 },
      phoneNumber: { type: "string", nullable: true, example: "+385 1 2345 678" },
      website: {
        type: "string",
        format: "uri",
        nullable: true,
        example: "https://example.com",
      },
      isOpen: { type: "boolean", example: true },
      openingHours: {
        nullable: true,
        allOf: [{ $ref: "#/components/schemas/OpeningHours" }],
      },
      images: {
        type: "array",
        description: "Photo URLs for the restaurant",
        items: { type: "string", format: "uri" },
      },
      rating: { type: "number", format: "float", minimum: 0, maximum: 5, example: 4.5 },
      userRatingCount: { type: "integer", example: 218 },
      reviews: {
        type: "array",
        items: { $ref: "#/components/schemas/Review" },
      },
    },
  },

  CreateFavoriteRequest: {
    type: "object",
    required: ["restaurantId", "name", "comment"],
    properties: {
      restaurantId: {
        type: "string",
        minLength: 1,
        maxLength: 255,
        description: "Google Place ID of the restaurant being favorited",
        example: "ChIJN1t_tDeuEmsRUsoyG83frY4",
      },
      name: {
        type: "string",
        minLength: 1,
        maxLength: 255,
        description: "Restaurant name, denormalized so the list renders without extra lookups",
        example: "Bistro Centar",
      },
      comment: {
        type: "string",
        minLength: 1,
        maxLength: 500,
        description: "Personal note about the restaurant",
        example: "Best carbonara in town.",
      },
    },
  },

  FavoriteRestaurant: {
    type: "object",
    required: ["id", "userId", "restaurantId", "name", "comment", "createdAt"],
    properties: {
      id: {
        type: "string",
        description: "Favorite record ID (not the restaurant ID)",
        example: "d2a7f1c0-6f4e-4f3a-9e0b-9c1e2f3a4b5c",
      },
      userId: {
        type: "string",
        description: "Browser fingerprint the favorite belongs to",
        example: "b7f1c0d2a76f4e4f",
      },
      restaurantId: { type: "string", example: "ChIJN1t_tDeuEmsRUsoyG83frY4" },
      name: { type: "string", example: "Bistro Centar" },
      comment: { type: "string", example: "Best carbonara in town." },
      createdAt: { type: "string", format: "date-time", example: "2026-07-27T18:21:00.000Z" },
    },
  },

  GeocodeResponse: {
    type: "object",
    required: ["name", "latitude", "longitude"],
    properties: {
      name: {
        type: "string",
        description: "Sublocality name when available, otherwise the locality name",
        example: "Donji Grad",
      },
      latitude: { type: "number", format: "double", example: 45.8131 },
      longitude: { type: "number", format: "double", example: 15.9772 },
    },
  },

  HealthResponse: {
    type: "object",
    required: ["status"],
    properties: {
      status: { type: "string", example: "ok" },
    },
  },
};
