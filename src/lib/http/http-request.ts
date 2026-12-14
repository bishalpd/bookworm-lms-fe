import type { AxiosInstance, AxiosRequestConfig } from "axios";
import type { z } from "zod";
import { HttpError, normalizeHttpError } from "./http-error";

type QueryValue = string | number | boolean | null | undefined;
export interface RequestOptions<TResponse> {
  params?: Record<string, QueryValue | QueryValue[]>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  contentType?:
    | "application/json"
    | "application/x-www-form-urlencoded"
    | "multipart/form-data";
  schema?: z.ZodType<TResponse>;
}

/** Bind once to the appropriate transport. Return the response body without adding an envelope. */
export function createHttpRequest(client: AxiosInstance) {
  async function request<TResponse, TBody = never>(
    method: string,
    path: string,
    body?: TBody,
    options: RequestOptions<TResponse> = {},
  ): Promise<TResponse> {
    const { contentType, schema, ...config } = options;
    const headers = { ...config.headers };
    let data: unknown = body;
    if (contentType === "application/x-www-form-urlencoded") {
      if (!(body instanceof URLSearchParams))
        throw new HttpError({
          status: 400,
          code: "INVALID_ENCODING",
          message: "URL-encoded requests require URLSearchParams.",
          fields: [],
        });
      data = body.toString();
      headers["Content-Type"] = contentType;
    } else if (
      contentType === "multipart/form-data" ||
      body instanceof FormData
    ) {
      // Axios/browser generates the boundary; a bare Content-Type would break uploads.
      for (const key of Object.keys(headers))
        if (key.toLowerCase() === "content-type") delete headers[key];
      if (!(body instanceof FormData))
        throw new HttpError({
          status: 400,
          code: "INVALID_ENCODING",
          message: "Multipart requests require FormData.",
          fields: [],
        });
    } else if (body !== undefined)
      headers["Content-Type"] = contentType ?? "application/json";
    try {
      const response = await client.request<TResponse>({
        ...config,
        headers,
        method,
        url: path,
        data,
      } as AxiosRequestConfig<TBody>);
      if (!schema) return response.data;
      const result = schema.safeParse(response.data);
      if (!result.success)
        throw new HttpError({
          status: 502,
          code: "INVALID_RESPONSE",
          message: "The service returned an unexpected response.",
          fields: [],
        });
      return result.data;
    } catch (error) {
      throw normalizeHttpError(error);
    }
  }
  return {
    get: <TResponse>(path: string, options?: RequestOptions<TResponse>) =>
      request<TResponse>("GET", path, undefined, options),
    post: <TResponse, TBody>(
      path: string,
      body: TBody,
      options?: RequestOptions<TResponse>,
    ) => request<TResponse, TBody>("POST", path, body, options),
    put: <TResponse, TBody>(
      path: string,
      body: TBody,
      options?: RequestOptions<TResponse>,
    ) => request<TResponse, TBody>("PUT", path, body, options),
    patch: <TResponse, TBody>(
      path: string,
      body: TBody,
      options?: RequestOptions<TResponse>,
    ) => request<TResponse, TBody>("PATCH", path, body, options),
    delete: <TResponse, TBody = never>(
      path: string,
      body?: TBody,
      options?: RequestOptions<TResponse>,
    ) => request<TResponse, TBody>("DELETE", path, body, options),
  };
}
