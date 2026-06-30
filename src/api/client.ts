import type { APIErrorResponse } from "../types/boreas";

// ponytail: one URL — /api (Vite proxy → local Boreas) or https://your-deployed-boreas
export const API_BASE = (import.meta.env.VITE_BOREAS_API_URL ?? "/api").replace(
  /\/$/,
  "",
);

export class BoreasError extends Error {
  status: number;
  errors: APIErrorResponse["errors"];

  constructor(
    message: string,
    status: number,
    errors: APIErrorResponse["errors"] = [],
  ) {
    super(message);
    this.name = "BoreasError";
    this.status = status;
    this.errors = errors;
  }
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export async function parseJsonResponse<T>(
  response: Response,
): Promise<{ data: T; requestId: string | null }> {
  const requestId = response.headers.get("X-Request-ID");
  const payload = (await response.json()) as {
    msg?: string;
    data?: T;
    errors?: APIErrorResponse["errors"];
  };

  if (!response.ok) {
    throw new BoreasError(
      payload.msg ?? `Request failed: ${response.status}`,
      response.status,
      payload.errors ?? [],
    );
  }

  return { data: payload.data as T, requestId };
}
