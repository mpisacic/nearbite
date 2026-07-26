import { config } from "../config";
import { UpstreamApiError } from "../types/result";

type HttpMethod = "GET" | "POST";

export async function apiRequest<T>(
  path: string,
  method: HttpMethod,
  fieldMask: string | null,
  body: object | null,
): Promise<T> {
  const headers: Record<string, string> = {
    "X-Goog-Api-Key": config.googlePlacesApiKey,
    "Content-Type": "application/json",
  };

  if (fieldMask) {
    headers["X-Goog-FieldMask"] = fieldMask;
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new UpstreamApiError(
      `Upstream API error: ${res.status} ${res.statusText} — ${errorBody}`,
      res.status,
    );
  }

  return res.json() as Promise<T>;
}
