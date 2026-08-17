import { UpstreamError, UpstreamErrorKind } from "./upstream-error";

export type HttpMethod = "GET" | "POST";

export interface HttpRequest {
  url: string;
  method: HttpMethod;
  /** Google `X-Goog-FieldMask` header; omitted when null. */
  fieldMask?: string | null;
  body?: object | null;
}

/**
 * Outbound HTTP seam. Services depend on this interface rather than on
 * `fetch`, so they can be tested without network access.
 */
export interface HttpClient {
  request<T>(request: HttpRequest): Promise<T>;
}

/** `fetch`-backed client for the Google Places / Geocoding APIs. */
export class GoogleApiClient implements HttpClient {
  constructor(private readonly apiKey: string) {}

  public async request<T>({ url, method, fieldMask, body }: HttpRequest): Promise<T> {
    const headers: Record<string, string> = {
      "X-Goog-Api-Key": this.apiKey,
      "Content-Type": "application/json",
    };

    if (fieldMask) {
      headers["X-Goog-FieldMask"] = fieldMask;
    }

    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok) {
      const errorBody = await res.text();
      throw new UpstreamError(
        GoogleApiClient.kindFor(res.status, errorBody),
        `Google API error: ${res.status} ${res.statusText} — ${errorBody}`,
      );
    }

    return res.json() as Promise<T>;
  }

  /**
   * Google's status semantics, which live here rather than in shared code
   * because they are this provider's contract, not a general rule.
   *
   * The body matters as well as the status: Google reports a rejected API key
   * as a 400, the same status it uses for a caller's malformed place ID. Left
   * on status alone, a misconfigured deployment would report every request as
   * the caller's fault.
   */
  private static kindFor(status: number, body: string): UpstreamErrorKind {
    if (GoogleApiClient.isConfigurationFailure(body)) return "misconfigured";
    if (status === 400) return "bad_request"; // e.g. a malformed place ID
    if (status === 404) return "not_found";
    if (status === 429) return "rate_limited";
    // 403 (key/quota) and 5xx are our problem or their outage, not the caller's.
    return "unavailable";
  }

  /** `error.details[].reason` values that mean our own setup is at fault. */
  private static readonly CONFIGURATION_REASONS = new Set([
    "API_KEY_INVALID",
    "API_KEY_SERVICE_BLOCKED",
    "API_KEY_HTTP_REFERRER_BLOCKED",
    "API_KEY_IP_ADDRESS_BLOCKED",
    "SERVICE_DISABLED",
    "BILLING_DISABLED",
    "ACCESS_TOKEN_EXPIRED",
  ]);

  private static isConfigurationFailure(body: string): boolean {
    try {
      const parsed = JSON.parse(body) as {
        error?: { details?: Array<{ reason?: string }> };
      };

      return (parsed.error?.details ?? []).some(
        (detail) => detail.reason && GoogleApiClient.CONFIGURATION_REASONS.has(detail.reason),
      );
    } catch {
      // Not JSON (an HTML error page, a proxy response): judge on status alone.
      return false;
    }
  }
}
