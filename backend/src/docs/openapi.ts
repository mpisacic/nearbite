import { OpenAPIV3 } from "openapi-types";
import { schemas } from "./schemas";

const errorResponse = (description: string): OpenAPIV3.ResponseObject => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
    },
  },
});

const latitudeParam: OpenAPIV3.ParameterObject = {
  name: "latitude",
  in: "query",
  required: true,
  description: "Latitude of the search point in decimal degrees",
  schema: { type: "number", format: "double", minimum: -90, maximum: 90 },
  example: 45.8131,
};

const longitudeParam: OpenAPIV3.ParameterObject = {
  name: "longitude",
  in: "query",
  required: true,
  description: "Longitude of the search point in decimal degrees",
  schema: { type: "number", format: "double", minimum: -180, maximum: 180 },
  example: 15.9772,
};

export const openApiDocument: OpenAPIV3.Document = {
  openapi: "3.0.3",
  info: {
    title: "NearBite API",
    version: "1.0.0",
    description: [
      "REST API for discovering nearby restaurants, viewing their details and reviews,",
      "and saving favorites.",
      "",
      "**Authentication** — every endpoint except `/health` requires an",
      "`Authorization: Bearer <fingerprint>` header. The token is a browser fingerprint",
      "rather than a signed credential, so it identifies a client without authenticating",
      "one; it can be trivially spoofed. This is a deliberate MVP trade-off to avoid a",
      "login system.",
      "",
      "**Caching** — successful `GET` responses are cached in-process for 15 minutes,",
      "keyed by user, path and query string. Writing to `/favorites` invalidates that",
      "user's cached favorites.",
    ].join("\n"),
  },
  servers: [
    { url: "http://localhost:3000/api/v1", description: "Local development" },
    { url: "/api/v1", description: "Same origin as the docs" },
  ],
  tags: [
    { name: "Health", description: "Service liveness" },
    { name: "Search", description: "Nearby restaurant search" },
    { name: "Restaurants", description: "Restaurant details and reviews" },
    { name: "Favorites", description: "Per-user saved restaurants" },
    { name: "Geocode", description: "Reverse geocoding of coordinates" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Browser fingerprint passed as a bearer token — see the note above.",
      },
    },
    schemas: schemas as Record<string, OpenAPIV3.SchemaObject>,
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Health check",
        description: "Liveness probe used by Docker. The only endpoint that does not require auth.",
        security: [],
        responses: {
          "200": {
            description: "Service is up",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
        },
      },
    },

    "/search": {
      get: {
        tags: ["Search"],
        summary: "Search nearby restaurants",
        description:
          "Returns up to 20 restaurants within 1.5 km of the given point, each annotated with " +
          "its straight-line distance from that point.",
        parameters: [
          latitudeParam,
          longitudeParam,
          {
            name: "minRating",
            in: "query",
            required: false,
            description: "Drop results rated below this value",
            schema: { type: "number", format: "float", minimum: 0, maximum: 5 },
            example: 4,
          },
        ],
        responses: {
          "200": {
            description: "Matching restaurants",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SearchResponse" },
              },
            },
          },
          "400": errorResponse("`latitude` or `longitude` missing, not a number, or out of range"),
          "401": errorResponse("Missing or malformed Authorization header"),
          "429": errorResponse("Rate limit exceeded for this caller"),
          "502": errorResponse("Google Places API unavailable or rejected the request"),
        },
      },
    },

    "/restaurant": {
      get: {
        tags: ["Restaurants"],
        summary: "Get restaurant details",
        description: "Returns full details for a single restaurant, including reviews and photos.",
        parameters: [
          {
            name: "id",
            in: "query",
            required: true,
            description: "Google Place ID",
            schema: { type: "string" },
            example: "ChIJN1t_tDeuEmsRUsoyG83frY4",
          },
        ],
        responses: {
          "200": {
            description: "Restaurant details",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RestaurantDetail" },
              },
            },
          },
          "400": errorResponse("`id` missing, or rejected by the Places API"),
          "401": errorResponse("Missing or malformed Authorization header"),
          "404": errorResponse("No place matches the given ID"),
          "429": errorResponse("Rate limit exceeded for this caller"),
          "502": errorResponse("Google Places API unavailable"),
        },
      },
    },

    "/favorites": {
      get: {
        tags: ["Favorites"],
        summary: "List favorites",
        description: "Returns the authenticated user's favorites, newest first.",
        responses: {
          "200": {
            description: "The user's favorites",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/FavoriteRestaurant" },
                },
              },
            },
          },
          "401": errorResponse("Missing or malformed Authorization header"),
          "503": errorResponse("Database unavailable"),
        },
      },
      post: {
        tags: ["Favorites"],
        summary: "Add a favorite",
        description:
          "Saves a restaurant to the authenticated user's favorites. A user can favorite a " +
          "given restaurant only once.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateFavoriteRequest" },
            },
          },
        },
        responses: {
          "201": {
            description: "Favorite created",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/FavoriteRestaurant" },
              },
            },
          },
          "400": errorResponse(
            "A required field is missing or empty, or a field exceeds its maximum length",
          ),
          "401": errorResponse("Missing or malformed Authorization header"),
          "409": errorResponse("Restaurant is already in the user's favorites"),
          "503": errorResponse("Database unavailable"),
        },
      },
    },

    "/favorites/{id}": {
      delete: {
        tags: ["Favorites"],
        summary: "Remove a favorite",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "Favorite record ID (not the restaurant ID)",
            schema: { type: "string", format: "uuid" },
            example: "d2a7f1c0-6f4e-4f3a-9e0b-9c1e2f3a4b5c",
          },
        ],
        responses: {
          "200": {
            description: "Favorite removed",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["success"],
                  properties: { success: { type: "boolean", example: true } },
                },
              },
            },
          },
          "400": errorResponse("`id` is not a valid UUID"),
          "401": errorResponse("Missing or malformed Authorization header"),
          "403": errorResponse("The favorite belongs to another user"),
          "404": errorResponse("No favorite matches the given ID"),
          "503": errorResponse("Database unavailable"),
        },
      },
    },

    "/geocode": {
      get: {
        tags: ["Geocode"],
        summary: "Reverse geocode coordinates",
        description:
          "Resolves a coordinate pair to a place name — the sublocality when Google returns " +
          "one, otherwise the locality.",
        parameters: [latitudeParam, longitudeParam],
        responses: {
          "200": {
            description: "Resolved place name",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/GeocodeResponse" },
              },
            },
          },
          "400": errorResponse("`latitude` or `longitude` missing, not a number, or out of range"),
          "401": errorResponse("Missing or malformed Authorization header"),
          "404": errorResponse("No place name could be resolved for the coordinates"),
          "429": errorResponse("Rate limit exceeded for this caller"),
          "502": errorResponse("Google Geocoding API unavailable"),
        },
      },
    },
  },
};
