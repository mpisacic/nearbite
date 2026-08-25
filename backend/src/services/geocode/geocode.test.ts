import { describe, it, expect } from "vitest";
import { GeocodeService } from "./index";
import { FakeHttpClient } from "../../test/fakes";

const POINT = { latitude: 45.815, longitude: 15.9819 };

const result = (types: string[], components: Array<{ shortText: string; types: string[] }>) => ({
  placeId: "abc",
  location: { latitude: 45.815, longitude: 15.9819 },
  formattedAddress: "Somewhere",
  types,
  addressComponents: components.map((c) => ({ longText: c.shortText, ...c })),
});

describe("GeocodeService", () => {
  it("prefers a sublocality over a locality", async () => {
    const http = new FakeHttpClient().queue({
      results: [
        result(["locality"], [{ shortText: "Zagreb", types: ["locality"] }]),
        result(["sublocality"], [{ shortText: "Trešnjevka", types: ["sublocality"] }]),
      ],
    });

    const response = await new GeocodeService(http).reverseGeocode(POINT);

    expect(response.success && response.data.name).toBe("Trešnjevka");
  });

  it("falls back to the locality when no sublocality is present", async () => {
    const http = new FakeHttpClient().queue({
      results: [result(["locality"], [{ shortText: "Zagreb", types: ["locality"] }])],
    });

    const response = await new GeocodeService(http).reverseGeocode(POINT);

    expect(response.success && response.data).toEqual({ name: "Zagreb", ...POINT });
  });

  it("falls back to the first result's locality component", async () => {
    const http = new FakeHttpClient().queue({
      results: [result(["premise"], [{ shortText: "Zagreb", types: ["locality"] }])],
    });

    const response = await new GeocodeService(http).reverseGeocode(POINT);

    expect(response.success && response.data.name).toBe("Zagreb");
  });

  it("returns 404 when upstream has no results", async () => {
    const http = new FakeHttpClient().queue({ results: [] });
    const response = await new GeocodeService(http).reverseGeocode(POINT);

    expect(response).toMatchObject({ success: false, status: 404 });
  });

  it("returns 404 when no result carries a usable name", async () => {
    const http = new FakeHttpClient().queue({
      results: [result(["premise"], [{ shortText: "1", types: ["street_number"] }])],
    });

    const response = await new GeocodeService(http).reverseGeocode(POINT);

    expect(response).toMatchObject({ success: false, status: 404 });
  });
});
