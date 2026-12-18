import type { FieldError, PublicUser } from "@/types";

/** The JSON fields shared by PingBoard API responses. */
export type ApiPayload = {
  error?: string;
  details?: FieldError[];
  ok?: boolean;
  user?: PublicUser;
};

/**
 * Send a JSON request to the API and return its parsed response.
 * Pass a response type when an endpoint returns a known data shape.
 */
export async function apiFetch<TData extends ApiPayload = ApiPayload>(
  url: string,
  options: { method?: string; body?: object } = {}
): Promise<{ ok: boolean; status: number; data: TData | null }> {
  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers: options.body ? { "Content-Type": "application/json" } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data: TData | null = response.status === 204
    ? null
    : (await response.json()) as TData;

  // A 401 from login means incorrect credentials; other 401s mean the session expired.
  if (response.status === 401 && url !== "/api/auth/login") {
    if (typeof window !== "undefined") window.location.href = "/login";
  }

  return { ok: response.ok, status: response.status, data };
}
