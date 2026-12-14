"use client";
import axios from "axios";
import { HttpError, normalizeHttpError } from "./http-error";
import { createHttpRequest } from "./http-request";

export const AUTH_EXPIRED_EVENT = "bookworm:auth-expired";
let expiryNotified = false;
export function resetAuthExpiryNotification() {
  expiryNotified = false;
}
const client = axios.create({
  baseURL: "/api",
  timeout: 20000,
  allowAbsoluteUrls: false,
  headers: { Accept: "application/json" },
});
client.interceptors.request.use((config) => {
  if (!/^\/[a-z0-9/_-]+$/i.test(config.url ?? ""))
    throw new HttpError({
      status: 400,
      code: "INVALID_TARGET",
      message: "Only same-origin BFF endpoints are allowed.",
      fields: [],
    });
  // Browser code never supplies credentials or reads the HttpOnly cookie.
  config.headers.delete("Authorization");
  return config;
});
client.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeHttpError(error);
    if (
      normalized.status === 401 &&
      !expiryNotified &&
      typeof window !== "undefined"
    ) {
      expiryNotified = true;
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(normalized);
  },
);
export const browserHttp = createHttpRequest(client);
