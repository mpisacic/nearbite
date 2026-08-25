import { describe, it, expect, vi, afterEach } from "vitest";
import { GoogleApiClient } from "./client";
import { UpstreamError } from "./upstream-error";

function stubFetch(status: number, body = "{}") {
  const mock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: "",
    text: async () => body,
    json: async () => JSON.parse(body),
  });
  vi.stubGlobal("fetch", mock);
  return mock;
}

const client = new GoogleApiClient("test-key");
const call = () => client.request({ url: "https://example.test/places", method: "GET" });

describe("GoogleApiClient", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sends the API key and field mask headers", async () => {
    const fetchMock = stubFetch(200, '{"places":[]}');

    await client.request({
      url: "https://example.test/places",
      method: "POST",
      fieldMask: "places.id",
      body: { a: 1 },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.test/places",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "X-Goog-Api-Key": "test-key",
          "X-Goog-FieldMask": "places.id",
        }),
        body: '{"a":1}',
      }),
    );
  });

  it("omits the field mask header when none is given", async () => {
    const fetchMock = stubFetch(200);
    await call();

    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty("X-Goog-FieldMask");
  });

  // Google's status semantics belong to this client — these pin them.
  it.each([
    [400, "bad_request"],
    [404, "not_found"],
    [429, "rate_limited"],
    [403, "unavailable"],
    [500, "unavailable"],
    [503, "unavailable"],
  ])("translates a %i response into an UpstreamError of kind %s", async (status, kind) => {
    stubFetch(status, "upstream detail");

    await expect(call()).rejects.toMatchObject({ name: "UpstreamError", kind });
  });

  describe("configuration failures", () => {
    // Google reports a rejected key as a 400 — the same status as a caller's
    // malformed place ID. Only the body tells them apart.
    const googleError = (code: number, reason: string) =>
      JSON.stringify({
        error: {
          code,
          message: "API key not valid. Please pass a valid API key.",
          status: "INVALID_ARGUMENT",
          details: [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason }],
        },
      });

    it.each([
      [400, "API_KEY_INVALID"],
      [403, "SERVICE_DISABLED"],
      [403, "API_KEY_HTTP_REFERRER_BLOCKED"],
      [403, "BILLING_DISABLED"],
    ])("treats a %i / %s as misconfigured, not a client error", async (status, reason) => {
      stubFetch(status, googleError(status, reason));

      await expect(call()).rejects.toMatchObject({ kind: "misconfigured" });
    });

    it("still reports a genuine 400 as a client error", async () => {
      stubFetch(400, googleError(400, "INVALID_ARGUMENT"));

      await expect(call()).rejects.toMatchObject({ kind: "bad_request" });
    });

    it("falls back to the status when the body is not JSON", async () => {
      stubFetch(400, "<html>Bad Request</html>");

      await expect(call()).rejects.toMatchObject({ kind: "bad_request" });
    });

    it("falls back to the status when the body has no details", async () => {
      stubFetch(400, JSON.stringify({ error: { code: 400, message: "bad place id" } }));

      await expect(call()).rejects.toMatchObject({ kind: "bad_request" });
    });
  });

  it("keeps the upstream body in the error message for logs", async () => {
    stubFetch(500, "quota exhausted");

    await expect(call()).rejects.toThrow(/quota exhausted/);
  });

  it("does not leak the API key into the error message", async () => {
    stubFetch(403, "forbidden");

    await call().catch((err: UpstreamError) => {
      expect(err.message).not.toContain("test-key");
    });
    expect.assertions(1);
  });
});
