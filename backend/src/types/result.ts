export type ServiceResult<T = void> =
  { success: true; data: T } | { success: false; error: string; status: number };

export function serviceError(status: number, error: string): ServiceResult<never> {
  return { success: false, error, status };
}

/** Structured error thrown by api.ts when an upstream request fails. */
export class UpstreamApiError extends Error {
  constructor(
    message: string,
    public upstreamStatus: number,
  ) {
    super(message);
    this.name = "UpstreamApiError";
  }
}

/** Map upstream HTTP statuses to client-facing error codes. */
export function parseUpstreamError(err: unknown): { error: string; status: number } {
  if (err instanceof UpstreamApiError) {
    const { upstreamStatus } = err;
    // Google 400 = bad client request (e.g. invalid place ID) → our 400
    // Google 404 = place not found → our 404
    // Google 403/429/5xx = our problem or upstream outage → our 502
    if (upstreamStatus === 400)
      return { error: "Invalid request to upstream service", status: 400 };
    if (upstreamStatus === 404) return { error: "Place not found", status: 404 };
    return { error: "Upstream service unavailable", status: 502 };
  }

  return { error: "Internal server error", status: 500 };
}
