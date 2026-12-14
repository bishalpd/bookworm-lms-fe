import "server-only";
import { normalizeHttpError } from "./http-error";
export function privateJson<T>(body: T, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
export function routeError(error: unknown) {
  const normalized = normalizeHttpError(error);
  return privateJson({ error: normalized.toJSON() }, normalized.status);
}
