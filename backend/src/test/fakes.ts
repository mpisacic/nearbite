import { FavoriteRestaurant } from "@nearbite/shared";
import { randomUUID } from "node:crypto";
import { HttpClient, HttpRequest } from "../http/client";
import { FavoritesRepository, NewFavorite } from "../repositories/favorites";
import { RepositoryError, RepositoryErrorKind } from "../repositories/errors";

/** Records outgoing requests and replays queued responses. */
export class FakeHttpClient implements HttpClient {
  public readonly requests: HttpRequest[] = [];
  private responses: Array<unknown | Error> = [];

  public queue(response: unknown): this {
    this.responses.push(response);
    return this;
  }

  public queueError(error: Error): this {
    this.responses.push(error);
    return this;
  }

  public async request<T>(request: HttpRequest): Promise<T> {
    this.requests.push(request);
    const next = this.responses.shift();

    if (next === undefined) {
      throw new Error(`FakeHttpClient: no queued response for ${request.method} ${request.url}`);
    }
    if (next instanceof Error) {
      throw next;
    }

    return next as T;
  }
}

/** In-memory favourites store honouring the same uniqueness rule as Postgres. */
export class InMemoryFavoritesRepository implements FavoritesRepository {
  private rows: FavoriteRestaurant[] = [];

  /** Forces the next repository call to fail, to exercise error mapping. */
  public failNextWith: RepositoryErrorKind | null = null;

  public seed(favorite: FavoriteRestaurant): this {
    this.rows.push(favorite);
    return this;
  }

  private guard(): void {
    if (this.failNextWith) {
      const kind = this.failNextWith;
      this.failNextWith = null;
      throw new RepositoryError(kind, `forced ${kind}`);
    }
  }

  public async findByUser(userId: string): Promise<FavoriteRestaurant[]> {
    this.guard();
    return this.rows
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public async findById(id: string): Promise<FavoriteRestaurant | null> {
    this.guard();
    return this.rows.find((r) => r.id === id) ?? null;
  }

  public async findByUserAndRestaurant(
    userId: string,
    restaurantId: string,
  ): Promise<FavoriteRestaurant | null> {
    this.guard();
    return this.rows.find((r) => r.userId === userId && r.restaurantId === restaurantId) ?? null;
  }

  public async create(favorite: NewFavorite): Promise<FavoriteRestaurant> {
    this.guard();

    if (
      this.rows.some(
        (r) => r.userId === favorite.userId && r.restaurantId === favorite.restaurantId,
      )
    ) {
      throw new RepositoryError("conflict", "Unique constraint violation");
    }

    const row: FavoriteRestaurant = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      ...favorite,
    };
    this.rows.push(row);
    return row;
  }

  public async delete(id: string): Promise<void> {
    this.guard();
    const index = this.rows.findIndex((r) => r.id === id);

    if (index === -1) {
      throw new RepositoryError("not_found", "Record not found");
    }
    this.rows.splice(index, 1);
  }
}
