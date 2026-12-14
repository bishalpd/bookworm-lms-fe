import axios from "axios";
import { z } from "zod";

export interface FieldError {
  field: string;
  message: string;
}
export interface HttpErrorDetails {
  status: number;
  code: string;
  message: string;
  fields: FieldError[];
}
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldError[];
  constructor(details: HttpErrorDetails) {
    super(details.message);
    this.name = "HttpError";
    this.status = details.status;
    this.code = details.code;
    this.fields = details.fields;
  }
  toJSON(): HttpErrorDetails {
    return {
      status: this.status,
      code: this.code,
      message: this.message,
      fields: this.fields,
    };
  }
}
const statusMessages: Record<number, string> = {
  400: "The request could not be completed.",
  401: "Please sign in to continue.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "This change conflicts with an existing record.",
  422: "Please check the submitted fields.",
  429: "Too many requests. Please try again later.",
};
const fieldSchema = z.object({ field: z.string(), message: z.string() });
const bffErrorSchema = z.object({
  error: z.object({
    status: z.number().int(),
    code: z.string(),
    message: z.string(),
    fields: z.array(fieldSchema),
  }),
});
const backendErrorSchema = z.object({
  message: z.string().optional(),
  data: z.array(fieldSchema).nullish(),
  detail: z
    .union([
      z.string(),
      z.array(
        z.object({
          loc: z.array(z.union([z.string(), z.number()])),
          msg: z.string(),
        }),
      ),
    ])
    .optional(),
});

export function normalizeHttpError(error: unknown): HttpError {
  if (error instanceof HttpError) return error;
  if (error instanceof z.ZodError)
    return new HttpError({
      status: 422,
      code: "VALIDATION_ERROR",
      message: statusMessages[422],
      fields: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  if (!axios.isAxiosError(error))
    return new HttpError({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Something went wrong. Please try again.",
      fields: [],
    });
  if (axios.isCancel(error) || error.code === "ERR_CANCELED")
    return new HttpError({
      status: 499,
      code: "CANCELED",
      message: "Request canceled.",
      fields: [],
    });
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")
    return new HttpError({
      status: 504,
      code: "TIMEOUT",
      message: "The service took too long to respond. Please try again.",
      fields: [],
    });
  if (!error.response)
    return new HttpError({
      status: 503,
      code: "NETWORK_ERROR",
      message: "Unable to connect to the service. Please try again.",
      fields: [],
    });
  const status = error.response.status;
  const bff = bffErrorSchema.safeParse(error.response.data);
  if (bff.success && bff.data.error.status === status)
    return new HttpError(bff.data.error);
  // Never retain Axios config, request bodies, raw response data, input values or headers.
  if (status >= 500)
    return new HttpError({
      status,
      code: "SERVER_ERROR",
      message: "The service is temporarily unavailable. Please try again.",
      fields: [],
    });
  const parsed = backendErrorSchema.safeParse(error.response.data);
  const backend = parsed.success ? parsed.data : undefined;
  const fields =
    backend?.data ??
    (Array.isArray(backend?.detail)
      ? backend.detail.map((item) => ({
          field: item.loc.join("."),
          message: item.msg,
        }))
      : []);
  return new HttpError({
    status,
    code:
      status === 401
        ? "UNAUTHENTICATED"
        : status === 422
          ? "VALIDATION_ERROR"
          : `HTTP_${status}`,
    message:
      backend?.message ??
      (typeof backend?.detail === "string" ? backend.detail : undefined) ??
      statusMessages[status] ??
      "The request could not be completed.",
    fields,
  });
}

export function getErrorMessage(error: unknown): string {
  // Local mock errors are intentional user-facing messages, separate from live HTTP normalization.
  if (error instanceof Error && !axios.isAxiosError(error))
    return error.message;
  return normalizeHttpError(error).message;
}
