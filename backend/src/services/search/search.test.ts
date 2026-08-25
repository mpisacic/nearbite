import { describe, it, expect } from "vitest";
import { SearchService } from "./index";
import { FakeHttpClient } from "../../test/fakes";
import { UpstreamError } from "../../http/upstream-error";

const place = (id: string, rating: number, lat = 45.815, lng = 15.9819) => ({
  id,
  displayName: { text: `Place ${id}`, languageCode: "en" },
  shortFormattedAddress: "Some street 1",
  nationalPhoneNumber: "+385 1 000 0000",
  websiteUri: "https://example.com",
  regularOpeningHours: { openNow: true },
  location: { latitude: lat, longitude: lng },
  rating,
});

const ZAGREB = { latitude: 45.815, longitude: 15.9819 };

describe("SearchService", () => {
  it("maps upstream places to restaurant summaries", async () => {
    const http = new FakeHttpClient().queue({ places: [place("a", 4.5)] });
    const result = await new SearchService(http).searchNearby(ZAGREB);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.data.radiusFromCenter).toBe(1500);
    expect(result.data.results).toEqual([
      expect.objectContaining({ id: "a", name: "Place a", rating: 4.5, isOpen: true, distance: 0 }),
    ]);
  });

  it("sends a circular location restriction around the requested point", async () => {
    const http = new FakeHttpClient().queue({ places: [] });
    await new SearchService(http).searchNearby(ZAGREB);

    expect(http.requests[0]).toMatchObject({
      method: "POST",
      body: {
        includedTypes: ["restaurant"],
        locationRestriction: { circle: { center: ZAGREB, radius: 1500 } },
      },
    });
  });

  it("filters out places below minRating", async () => {
    const http = new FakeHttpClient().queue({
      places: [place("a", 4.5), place("b", 3.2), place("c", 4.9)],
    });
    const result = await new SearchService(http).searchNearby({ ...ZAGREB, minRating: 4 });

    expect(result.success && result.data.results.map((r) => r.id)).toEqual(["a", "c"]);
  });

  it("treats a missing rating as 0 so it is filtered out", async () => {
    const withoutRating = { ...place("a", 0), rating: undefined };
    const http = new FakeHttpClient().queue({ places: [withoutRating] });
    const result = await new SearchService(http).searchNearby({ ...ZAGREB, minRating: 1 });

    expect(result.success && result.data.results).toEqual([]);
  });

  it("returns an empty result set when upstream omits `places`", async () => {
    const http = new FakeHttpClient().queue({});
    const result = await new SearchService(http).searchNearby(ZAGREB);

    expect(result.success && result.data.results).toEqual([]);
  });

  it("computes haversine distance from the search centre", async () => {
    // ~0.01 degrees of latitude ≈ 1.1 km
    const http = new FakeHttpClient().queue({ places: [place("a", 4, 45.825, 15.9819)] });
    const result = await new SearchService(http).searchNearby(ZAGREB);

    expect(result.success && Math.round(result.data.results[0].distance)).toBeCloseTo(1112, -1);
  });

  it("maps an upstream rate limit to a 502", async () => {
    const http = new FakeHttpClient().queueError(new UpstreamError("rate_limited", "slow down"));
    const result = await new SearchService(http).searchNearby(ZAGREB);

    expect(result).toEqual({ success: false, status: 502, error: "Upstream service unavailable" });
  });

  it("maps a misconfigured API key to a 502, not a client error", async () => {
    const http = new FakeHttpClient().queueError(
      new UpstreamError("misconfigured", "API key not valid"),
    );
    const result = await new SearchService(http).searchNearby(ZAGREB);

    expect(result).toEqual({ success: false, status: 502, error: "Upstream service unavailable" });
  });

  it("maps an unexpected error to a 500", async () => {
    const http = new FakeHttpClient().queueError(new Error("socket hang up"));
    const result = await new SearchService(http).searchNearby(ZAGREB);

    expect(result).toEqual({ success: false, status: 500, error: "Internal server error" });
  });
});
