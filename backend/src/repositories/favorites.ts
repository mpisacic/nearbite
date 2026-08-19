import { FavoriteRestaurant } from "@nearbite/shared";
import { PrismaClient } from "@prisma/client";
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientUnknownRequestError,
  PrismaClientValidationError,
} from "@prisma/client/runtime/library";
import { RepositoryError } from "./errors";

export interface NewFavorite {
  userId: string;
  restaurantId: string;
  name: string;
  comment: string;
}

/**
 * Data access for favourites. Returns domain objects or throws
 * `RepositoryError` — it knows nothing about HTTP status codes.
 */
export interface FavoritesRepository {
  findByUser(userId: string): Promise<FavoriteRestaurant[]>;
  findById(id: string): Promise<FavoriteRestaurant | null>;
  findByUserAndRestaurant(userId: string, restaurantId: string): Promise<FavoriteRestaurant | null>;
  create(favorite: NewFavorite): Promise<FavoriteRestaurant>;
  delete(id: string): Promise<void>;
}

interface FavoriteRow {
  id: string;
  userId: string;
  restaurantId: string;
  name: string;
  comment: string;
  createdAt: Date;
}

function toDomain(row: FavoriteRow): FavoriteRestaurant {
  return {
    id: row.id,
    userId: row.userId,
    restaurantId: row.restaurantId,
    name: row.name,
    comment: row.comment,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Maps a caught Prisma error onto the persistence-level error taxonomy. */
function toRepositoryError(err: unknown): RepositoryError {
  if (err instanceof PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return new RepositoryError("conflict", "Unique constraint violation", err);
      case "P2025":
        return new RepositoryError("not_found", "Record not found", err);
      case "P2003":
        return new RepositoryError("invalid_reference", "Foreign key constraint failed", err);
      case "P2000":
        return new RepositoryError("invalid_input", "Input value too long", err);
      case "P2012":
        return new RepositoryError("invalid_input", "Missing required value", err);
      case "P2014":
        return new RepositoryError("invalid_input", "Required relation violation", err);
      default:
        return new RepositoryError("unknown", `Prisma error ${err.code}: ${err.message}`, err);
    }
  }

  if (err instanceof PrismaClientValidationError) {
    return new RepositoryError("invalid_input", "Invalid database query", err);
  }

  if (err instanceof PrismaClientInitializationError) {
    return new RepositoryError("unavailable", "Database unavailable", err);
  }

  if (err instanceof PrismaClientUnknownRequestError) {
    return new RepositoryError("unknown", "Unknown database error", err);
  }

  if (err instanceof PrismaClientRustPanicError) {
    return new RepositoryError("unknown", "Database engine panic", err);
  }

  const message = err instanceof Error ? err.message : "Unexpected persistence error";
  return new RepositoryError("unknown", message, err);
}

async function run<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (err) {
    throw toRepositoryError(err);
  }
}

export class PrismaFavoritesRepository implements FavoritesRepository {
  constructor(private readonly prisma: PrismaClient) {}

  public findByUser(userId: string): Promise<FavoriteRestaurant[]> {
    return run(async () => {
      const rows = await this.prisma.favorite.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      return rows.map(toDomain);
    });
  }

  public findById(id: string): Promise<FavoriteRestaurant | null> {
    return run(async () => {
      const row = await this.prisma.favorite.findUnique({ where: { id } });
      return row ? toDomain(row) : null;
    });
  }

  public findByUserAndRestaurant(
    userId: string,
    restaurantId: string,
  ): Promise<FavoriteRestaurant | null> {
    return run(async () => {
      const row = await this.prisma.favorite.findUnique({
        where: { userId_restaurantId: { userId, restaurantId } },
      });
      return row ? toDomain(row) : null;
    });
  }

  public create(favorite: NewFavorite): Promise<FavoriteRestaurant> {
    return run(async () => toDomain(await this.prisma.favorite.create({ data: favorite })));
  }

  public delete(id: string): Promise<void> {
    return run(async () => {
      await this.prisma.favorite.delete({ where: { id } });
    });
  }
}
