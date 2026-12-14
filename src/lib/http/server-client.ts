import "server-only";
import axios from "axios";
import { getServerEnv } from "@/lib/config/server-env";
import { getAccessToken } from "@/lib/auth/session";
import { HttpError, normalizeHttpError } from "./http-error";
import { createHttpRequest } from "./http-request";

export interface ServerClientOptions {
  authenticated?: boolean;
  accessToken?: string;
}
/** Never export a singleton: each invocation captures only the current request's identity. */
export async function createServerClient({
  authenticated = true,
  accessToken,
}: ServerClientOptions = {}) {
  const token = authenticated
    ? (accessToken ?? (await getAccessToken()))
    : undefined;
  if (authenticated && !token)
    throw new HttpError({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Please sign in to continue.",
      fields: [],
    });
  const client = axios.create({
    baseURL: getServerEnv().BACKEND_API_URL,
    timeout: 15000,
    maxRedirects: 0,
    allowAbsoluteUrls: false,
    headers: { Accept: "application/json" },
  });
  client.interceptors.request.use((config) => {
    // Fixed backend origin and explicit service endpoints only; this is not an open proxy.
    const path = config.url ?? "";
    if (!/^\/api\/v1\/[a-z0-9/_-]+$/i.test(path) || path.includes(".."))
      throw new HttpError({
        status: 400,
        code: "INVALID_TARGET",
        message: "Invalid backend request target.",
        fields: [],
      });
    config.headers.delete("Cookie");
    config.headers.delete("Authorization");
    if (token) config.headers.set("Authorization", `Bearer ${token}`);
    return config;
  });
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => Promise.reject(normalizeHttpError(error)),
  );
  return client;
}
export async function serverHttp(options?: ServerClientOptions) {
  return createHttpRequest(await createServerClient(options));
}
