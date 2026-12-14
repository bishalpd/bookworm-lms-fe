import "server-only";
import { z } from "zod";
import { cache } from "react";
import { getAccessToken } from "@/lib/auth/session";
import { serverHttp } from "@/lib/http/server-client";
import { HttpError } from "@/lib/http/http-error";
import { authApi } from "./auth.api";
import {
  apiResponseSchema,
  changePasswordSchema,
  loginSchema,
  registrationSchema,
  tokenResponseSchema,
  userResponseSchema,
  currentUserSchema,
} from "@/features/auth/auth.schema";
import type {
  ChangePasswordInput,
  LoginInput,
  RegistrationInput,
  CurrentUser,
} from "@/features/auth/auth.types";
import type { APIResponse } from "@/types/api";

export async function signIn(input: LoginInput, signal?: AbortSignal) {
  const values = loginSchema.parse(input);
  return (await serverHttp({ authenticated: false })).post(
    authApi.login,
    new URLSearchParams(values),
    {
      contentType: "application/x-www-form-urlencoded",
      signal,
      schema: apiResponseSchema(tokenResponseSchema),
    },
  );
}
export async function signUp(input: RegistrationInput, signal?: AbortSignal) {
  return (await serverHttp({ authenticated: false })).post(
    authApi.register,
    registrationSchema.parse(input),
    { signal, schema: apiResponseSchema(userResponseSchema) },
  );
}
async function loadCurrentUser(
  token: string,
  signal?: AbortSignal,
): Promise<APIResponse<CurrentUser>> {
  const response = await (
    await serverHttp({ accessToken: token })
  ).get(authApi.me, { signal, schema: apiResponseSchema(userResponseSchema) });
  const user = requireResponseData(response);
  if (!user.is_active)
    throw new HttpError({
      status: 403,
      code: "INACTIVE_ACCOUNT",
      message: "Account is inactive",
      fields: [],
    });
  return { ...response, data: currentUserSchema.parse(user) };
}
// React cache is scoped to the current server render, never shared across users.
const currentUserForRender = cache(loadCurrentUser);
export async function getCurrentUser(
  options: { signal?: AbortSignal } = {},
): Promise<APIResponse<CurrentUser>> {
  const token = await getAccessToken();
  if (!token)
    throw new HttpError({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Please sign in to continue.",
      fields: [],
    });
  return options.signal
    ? loadCurrentUser(token, options.signal)
    : currentUserForRender(token);
}
/** Only available backend password operation: current user's own password. */
export async function changePassword(
  input: ChangePasswordInput,
  signal?: AbortSignal,
) {
  return (await serverHttp()).post(
    authApi.changePassword,
    changePasswordSchema.parse(input),
    { signal, schema: apiResponseSchema(z.null()) },
  );
}
export function requireResponseData<T>(response: APIResponse<T>): T {
  if (!response.success || response.data === null)
    throw new HttpError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "The service returned an unexpected response.",
      fields: [],
    });
  return response.data;
}
// Stateless JWT backend: no signOut/revocation service endpoint exists.
