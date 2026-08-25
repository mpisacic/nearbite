import { AppDependencies } from "../container";
import { AppOptions, createApp } from "../app";
import { ResponseCache } from "../middleware/caching";
import { FavoritesService } from "../services/favorites";
import { GeocodeService } from "../services/geocode";
import { RestaurantService } from "../services/restaurant";
import { SearchService } from "../services/search";
import { FakeHttpClient, InMemoryFavoritesRepository } from "./fakes";

export interface TestHarness {
  app: ReturnType<typeof createApp>;
  httpClient: FakeHttpClient;
  repository: InMemoryFavoritesRepository;
  deps: AppDependencies;
}

/** Builds a fully wired app with fake infrastructure — no network, no database. */
export function createTestApp(options: AppOptions = {}): TestHarness {
  const httpClient = new FakeHttpClient();
  const repository = new InMemoryFavoritesRepository();

  const deps: AppDependencies = {
    searchService: new SearchService(httpClient),
    restaurantService: new RestaurantService(httpClient),
    geocodeService: new GeocodeService(httpClient),
    favoritesService: new FavoritesService(repository),
    cache: new ResponseCache(),
  };

  return { app: createApp(deps, options), httpClient, repository, deps };
}

export const AUTH = { Authorization: "Bearer user-1" };
