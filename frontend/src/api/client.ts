const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

let bearerToken: string | null = null;

export function setBearerToken(token: string) {
  bearerToken = token;
}

export function getBearerToken(): string | null {
  return bearerToken;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (bearerToken) {
    headers["Authorization"] = `Bearer ${bearerToken}`;
  }

  const res = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { error?: string }).error ?? `Request failed with status ${res.status}`,
    );
  }

  return res.json();
}
