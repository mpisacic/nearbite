import { describe, it, expect, beforeEach } from "vitest";
import { FavoritesService } from "./index";
import { InMemoryFavoritesRepository } from "../../test/fakes";

const USER = "user-1";
const newFavorite = (restaurantId = "place-1") => ({
  userId: USER,
  restaurantId,
  name: "Pizzeria",
  comment: "Great crust",
});

describe("FavoritesService", () => {
  let repository: InMemoryFavoritesRepository;
  let service: FavoritesService;

  beforeEach(() => {
    repository = new InMemoryFavoritesRepository();
    service = new FavoritesService(repository);
  });

  it("creates a favourite and returns it", async () => {
    const result = await service.createFavorite(newFavorite());

    expect(result.success).toBe(true);
    expect(result.success && result.data).toMatchObject({
      userId: USER,
      restaurantId: "place-1",
      name: "Pizzeria",
    });
  });

  it("rejects a duplicate favourite with 409", async () => {
    await service.createFavorite(newFavorite());
    const result = await service.createFavorite(newFavorite());

    expect(result).toEqual({
      success: false,
      status: 409,
      error: "Restaurant already in favorites",
    });
  });

  it("returns only the caller's favourites, newest first", async () => {
    const created = await service.createFavorite(newFavorite("place-1"));
    await service.createFavorite({ ...newFavorite("place-2"), userId: "user-2" });

    const result = await service.getUserFavorites(USER);

    expect(result.success && result.data.map((f) => f.id)).toEqual([
      created.success ? created.data.id : "",
    ]);
  });

  it("deletes the caller's own favourite", async () => {
    const created = await service.createFavorite(newFavorite());
    const id = created.success ? created.data.id : "";

    expect(await service.deleteFavorite(id, USER)).toEqual({
      success: true,
      data: { success: true },
    });
    expect(await service.getUserFavorites(USER)).toEqual({ success: true, data: [] });
  });

  it("refuses to delete another user's favourite with 403", async () => {
    const created = await service.createFavorite(newFavorite());
    const id = created.success ? created.data.id : "";

    const result = await service.deleteFavorite(id, "someone-else");

    expect(result).toEqual({
      success: false,
      status: 403,
      error: "Cannot delete another user's favorite",
    });
    // ...and the record survives
    expect(await repository.findById(id)).not.toBeNull();
  });

  it("returns 404 when deleting a favourite that does not exist", async () => {
    const result = await service.deleteFavorite("missing-id", USER);

    expect(result).toEqual({ success: false, status: 404, error: "Favorite not found" });
  });

  it("maps a repository `unavailable` failure to 503", async () => {
    repository.failNextWith = "unavailable";
    const result = await service.getUserFavorites(USER);

    expect(result).toEqual({ success: false, status: 503, error: "Database unavailable" });
  });

  it("maps a repository `conflict` on create to 409", async () => {
    repository.failNextWith = "conflict";
    const result = await service.createFavorite(newFavorite());

    expect(result).toMatchObject({ success: false, status: 409 });
  });

  it("maps an unrecognised repository failure to 500", async () => {
    repository.failNextWith = "unknown";
    const result = await service.getUserFavorites(USER);

    expect(result).toEqual({ success: false, status: 500, error: "Internal server error" });
  });
});
