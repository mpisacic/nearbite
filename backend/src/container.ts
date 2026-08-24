import { PrismaClient } from "@prisma/client";
import { config } from "./config";
import { GoogleApiClient, HttpClient } from "./http/client";
import { ResponseCache } from "./middleware/caching";
import { PrismaFavoritesRepository } from "./repositories/favorites";
import { FavoritesService } from "./services/favorites";
import { GeocodeService } from "./services/geocode";
import { RestaurantService } from "./services/restaurant";
import { SearchService } from "./services/search";

/**
 * Everything `createApp` needs. Tests build this by hand with fakes; production
 * builds it from real infrastructure in `createDependencies`.
 */
export interface AppDependencies {
  searchService: SearchService;
  restaurantService: RestaurantService;
  geocodeService: GeocodeService;
  favoritesService: FavoritesService;
  cache: ResponseCache;
}

export interface Infrastructure {
  prisma: PrismaClient;
  httpClient: HttpClient;
}

/** Composition root: the only place that constructs real infrastructure. */
export function createDependencies(
  infrastructure?: Partial<Infrastructure>,
): AppDependencies & Infrastructure {
  const prisma = infrastructure?.prisma ?? new PrismaClient();
  const httpClient = infrastructure?.httpClient ?? new GoogleApiClient(config.googlePlacesApiKey);

  return {
    prisma,
    httpClient,
    searchService: new SearchService(httpClient),
    restaurantService: new RestaurantService(httpClient),
    geocodeService: new GeocodeService(httpClient),
    favoritesService: new FavoritesService(new PrismaFavoritesRepository(prisma)),
    cache: new ResponseCache(),
  };
}
