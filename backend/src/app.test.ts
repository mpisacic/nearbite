import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createTestApp, AUTH, TestHarness } from "./test/app";
import { UpstreamError } from "./http/upstream-error";

const SEARCH_OK = {
  places: [
    {
      id: "place-1",
      displayName: { text: "Pizzeria", languageCode: "en" },
      shortFormattedAddress: "Ilica 1",
      nationalPhoneNumber: "+385 1 000 0000",
      websiteUri: "https://example.com",
      regularOpeningHours: { openNow: true },
      location: { latitude: 45.815, longitude: 15.9819 },
      rating: 4.6,
    },
  ],
};

describe("API", () => {
  let harness: TestHarness;

  beforeEach(() => {
    harness = createTestApp();
  });

  describe("auth", () => {
    it("allows /health without a token", async () => {
      await request(harness.app).get("/api/v1/health").expect(200, { status: "ok" });
    });

    it("rejects a protected route without an Authorization header", async () => {
      const res = await request(harness.app).get("/api/v1/favorites").expect(401);
      expect(res.body.error).toMatch(/Missing Authorization header/);
    });

    it("rejects a malformed Authorization header", async () => {
      const res = await request(harness.app)
        .get("/api/v1/favorites")
        .set("Authorization", "user-1")
        .expect(401);
      expect(res.body.error).toMatch(/Invalid Authorization header format/);
    });
  });

  describe("docs", () => {
    it("serves the OpenAPI document without auth", async () => {
      const res = await request(harness.app).get("/api/v1/docs.json").expect(200);

      expect(res.body.openapi).toMatch(/^3\./);
      expect(Object.keys(res.body.paths)).toContain("/search");
    });

    it("serves Swagger UI under the helmet CSP", async () => {
      const res = await request(harness.app).get("/api/v1/docs/").expect(200);

      expect(res.text).toContain("swagger-ui");
      // Swagger UI ships inline assets; the CSP must allow them or the page is blank.
      expect(res.headers["content-security-policy"]).toContain("'unsafe-inline'");
    });
  });

  describe("validation", () => {
    it("rejects a search with missing coordinates", async () => {
      const res = await request(harness.app).get("/api/v1/search").set(AUTH).expect(400);
      expect(res.body.error).toContain("latitude");
    });

    it("rejects a non-numeric latitude", async () => {
      await request(harness.app)
        .get("/api/v1/search?latitude=abc&longitude=15.98")
        .set(AUTH)
        .expect(400);
    });

    it("rejects out-of-range coordinates before calling upstream", async () => {
      const res = await request(harness.app)
        .get("/api/v1/search?latitude=500&longitude=-9999")
        .set(AUTH)
        .expect(400);

      expect(res.body.error).toContain("latitude");
      expect(harness.httpClient.requests).toHaveLength(0);
    });

    it("rejects a minRating above 5", async () => {
      await request(harness.app)
        .get("/api/v1/search?latitude=45.8&longitude=15.9&minRating=9")
        .set(AUTH)
        .expect(400);
    });

    it("rejects a restaurant lookup with no id", async () => {
      await request(harness.app).get("/api/v1/restaurant").set(AUTH).expect(400);
    });

    it("rejects a favourite with a comment over 500 characters", async () => {
      const res = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send({ restaurantId: "place-1", name: "Pizzeria", comment: "x".repeat(501) })
        .expect(400);

      expect(res.body.error).toContain("comment");
    });

    it("rejects a favourite with missing fields", async () => {
      const res = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send({ restaurantId: "place-1" })
        .expect(400);

      expect(res.body.error).toContain("name");
      expect(res.body.error).toContain("comment");
    });

    it("strips unknown body fields instead of forwarding them to persistence", async () => {
      const res = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send({
          restaurantId: "place-1",
          name: "Pizzeria",
          comment: "Great crust",
          userId: "attacker",
          id: "forged-id",
        })
        .expect(201);

      expect(res.body.userId).toBe("user-1");
      expect(res.body.id).not.toBe("forged-id");
    });

    it("rejects a delete with a non-uuid id", async () => {
      await request(harness.app).delete("/api/v1/favorites/not-a-uuid").set(AUTH).expect(400);
    });
  });

  describe("search", () => {
    it("returns mapped results", async () => {
      harness.httpClient.queue(SEARCH_OK);

      const res = await request(harness.app)
        .get("/api/v1/search?latitude=45.815&longitude=15.9819")
        .set(AUTH)
        .expect(200);

      expect(res.body.radiusFromCenter).toBe(1500);
      expect(res.body.results[0]).toMatchObject({ id: "place-1", name: "Pizzeria", rating: 4.6 });
    });

    it("does not blame the caller for a rejected API key", async () => {
      harness.httpClient.queueError(new UpstreamError("misconfigured", "API key not valid"));

      const res = await request(harness.app)
        .get("/api/v1/search?latitude=45.815&longitude=15.9819")
        .set(AUTH)
        .expect(502);

      // The client learns nothing about our credentials.
      expect(res.body.error).toBe("Upstream service unavailable");
    });

    it("surfaces an upstream outage as 502", async () => {
      harness.httpClient.queueError(new UpstreamError("unavailable", "boom"));

      await request(harness.app)
        .get("/api/v1/search?latitude=45.815&longitude=15.9819")
        .set(AUTH)
        .expect(502);
    });
  });

  describe("favorites", () => {
    const favorite = { restaurantId: "place-1", name: "Pizzeria", comment: "Great crust" };

    it("creates, lists and deletes", async () => {
      const created = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send(favorite)
        .expect(201);

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, [created.body]);

      await request(harness.app)
        .delete(`/api/v1/favorites/${created.body.id}`)
        .set(AUTH)
        .expect(200, { success: true });

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, []);
    });

    it("returns 409 on a duplicate", async () => {
      await request(harness.app).post("/api/v1/favorites").set(AUTH).send(favorite).expect(201);
      await request(harness.app).post("/api/v1/favorites").set(AUTH).send(favorite).expect(409);
    });

    it("returns 403 when deleting another user's favourite", async () => {
      const created = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send(favorite)
        .expect(201);

      await request(harness.app)
        .delete(`/api/v1/favorites/${created.body.id}`)
        .set("Authorization", "Bearer user-2")
        .expect(403);
    });

    it("returns 503 when persistence is unavailable", async () => {
      harness.repository.failNextWith = "unavailable";
      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(503);
    });
  });

  describe("request correlation", () => {
    it("echoes a generated request id on every response", async () => {
      const res = await request(harness.app).get("/api/v1/health").expect(200);

      expect(res.headers["x-request-id"]).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it("reuses a well-formed inbound request id", async () => {
      const res = await request(harness.app)
        .get("/api/v1/health")
        .set("X-Request-Id", "trace-abc.123")
        .expect(200);

      expect(res.headers["x-request-id"]).toBe("trace-abc.123");
    });

    it("replaces an inbound id that is unsafe to echo", async () => {
      const res = await request(harness.app)
        .get("/api/v1/health")
        .set("X-Request-Id", "bad id <script>")
        .expect(200);

      expect(res.headers["x-request-id"]).not.toBe("bad id <script>");
    });

    it("tags a rejected request too, so failures stay traceable", async () => {
      const res = await request(harness.app).get("/api/v1/favorites").expect(401);

      expect(res.headers["x-request-id"]).toBeDefined();
    });

    it("gives each request a distinct id", async () => {
      const [a, b] = await Promise.all([
        request(harness.app).get("/api/v1/health"),
        request(harness.app).get("/api/v1/health"),
      ]);

      expect(a.headers["x-request-id"]).not.toBe(b.headers["x-request-id"]);
    });
  });

  describe("rate limiting", () => {
    const url = "/api/v1/search?latitude=45.815&longitude=15.9819";

    it("rejects a user once they exceed the limit", async () => {
      const limited = createTestApp({ upstreamRateLimit: 2 });
      limited.httpClient.queue(SEARCH_OK).queue(SEARCH_OK).queue(SEARCH_OK);

      await request(limited.app).get(url).set(AUTH).expect(200);
      await request(limited.app)
        .get(url + "&minRating=1")
        .set(AUTH)
        .expect(200);

      const res = await request(limited.app)
        .get(url + "&minRating=2")
        .set(AUTH)
        .expect(429);

      expect(res.body.error).toMatch(/Too many requests/);
    });

    it("meters each user separately", async () => {
      const limited = createTestApp({ upstreamRateLimit: 1 });
      limited.httpClient.queue(SEARCH_OK).queue(SEARCH_OK);

      await request(limited.app).get(url).set(AUTH).expect(200);
      await request(limited.app)
        .get(url + "&minRating=1")
        .set(AUTH)
        .expect(429);

      // A different user starts with a full budget.
      await request(limited.app).get(url).set("Authorization", "Bearer user-2").expect(200);
    });

    it("does not spend the budget on a cache hit", async () => {
      // The cache sits in front of the limiter on purpose: a hit costs nothing
      // upstream, so it should not count against a quota that exists to
      // protect the upstream.
      const limited = createTestApp({ upstreamRateLimit: 1 });
      limited.httpClient.queue(SEARCH_OK);

      await request(limited.app).get(url).set(AUTH).expect(200);
      await request(limited.app).get(url).set(AUTH).expect(200);

      expect(limited.httpClient.requests).toHaveLength(1);
    });

    it("does not rate limit the database-backed favourites routes", async () => {
      const limited = createTestApp({ upstreamRateLimit: 1 });

      for (let i = 0; i < 5; i++) {
        await request(limited.app).get("/api/v1/favorites").set(AUTH).expect(200);
      }
    });
  });

  describe("caching", () => {
    it("serves a repeated GET from cache without a second upstream call", async () => {
      harness.httpClient.queue(SEARCH_OK);
      const url = "/api/v1/search?latitude=45.815&longitude=15.9819";

      const first = await request(harness.app).get(url).set(AUTH).expect(200);
      const second = await request(harness.app).get(url).set(AUTH).expect(200);

      expect(second.body).toEqual(first.body);
      expect(harness.httpClient.requests).toHaveLength(1);
    });

    it("keeps caches separate per user", async () => {
      harness.httpClient.queue(SEARCH_OK).queue({ places: [] });
      const url = "/api/v1/search?latitude=45.815&longitude=15.9819";

      await request(harness.app).get(url).set(AUTH).expect(200);
      const other = await request(harness.app)
        .get(url)
        .set("Authorization", "Bearer user-2")
        .expect(200);

      expect(other.body.results).toEqual([]);
      expect(harness.httpClient.requests).toHaveLength(2);
    });

    it("does not cache an upstream failure", async () => {
      harness.httpClient.queueError(new UpstreamError("unavailable", "boom")).queue(SEARCH_OK);
      const url = "/api/v1/search?latitude=45.815&longitude=15.9819";

      await request(harness.app).get(url).set(AUTH).expect(502);
      await request(harness.app).get(url).set(AUTH).expect(200);
    });

    it("invalidates the favourites cache after a delete", async () => {
      const created = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send({ restaurantId: "place-1", name: "Pizzeria", comment: "Great crust" })
        .expect(201);

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, [created.body]);

      await request(harness.app)
        .delete(`/api/v1/favorites/${created.body.id}`)
        .set(AUTH)
        .expect(200);

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, []);
    });

    it("does not invalidate when a write fails", async () => {
      const favorite = { restaurantId: "place-1", name: "Pizzeria", comment: "Great crust" };
      const created = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send(favorite)
        .expect(201);

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, [created.body]);

      // Rejected as a duplicate — nothing changed, so the cached list still stands.
      await request(harness.app).post("/api/v1/favorites").set(AUTH).send(favorite).expect(409);

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, [created.body]);
    });

    it("invalidates the favourites cache after a write", async () => {
      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, []);

      const created = await request(harness.app)
        .post("/api/v1/favorites")
        .set(AUTH)
        .send({ restaurantId: "place-1", name: "Pizzeria", comment: "Great crust" })
        .expect(201);

      await request(harness.app).get("/api/v1/favorites").set(AUTH).expect(200, [created.body]);
    });
  });
});
