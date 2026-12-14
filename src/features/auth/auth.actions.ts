"use server";
import {
  signIn,
  signUp,
  changePassword,
  getCurrentUser,
  requireResponseData,
} from "@/services/auth/auth.server";
import { createSession, deleteSession } from "@/lib/auth/session";
import { HttpError, normalizeHttpError } from "@/lib/http/http-error";
import { dashboardForRole } from "@/lib/auth/roles";
import {
  changePasswordSchema,
  loginSchema,
  registrationSchema,
} from "./auth.schema";
import type { ActionResult, AuthNavigation } from "./auth.types";
import type { CurrentUser } from "./auth.types";
import { authenticate, authorizeRole } from "@/lib/auth/authorization";

function actionInput(input: unknown): unknown {
  return input instanceof FormData
    ? Object.fromEntries(input.entries())
    : input;
}
// Next.js enforces POST and Origin/Host checks for these actions. Do not widen allowedOrigins.
// Successful actions return only a fixed internal destination; the client clears cache and replaces the route.
export async function signInAction(
  input: unknown,
): Promise<ActionResult<AuthNavigation>> {
  let sessionCreated = false;
  try {
    const token = requireResponseData(
      await signIn(loginSchema.parse(actionInput(input))),
    );
    await createSession(token.access_token);
    sessionCreated = true;
    const user = requireResponseData(await getCurrentUser());
    const redirectTo = dashboardForRole(user.role.name);
    if (!redirectTo)
      throw new HttpError({
        status: 403,
        code: "UNSUPPORTED_ROLE",
        message: "Your account does not have access to this application.",
        fields: [],
      });
    return { ok: true, data: { redirectTo } };
  } catch (error) {
    if (sessionCreated) await deleteSession();
    return { ok: false, error: normalizeHttpError(error).toJSON() };
  }
}
export async function signUpAction(
  input: unknown,
): Promise<ActionResult<AuthNavigation>> {
  try {
    // Strip confirmation/unknown fields; public registration never sends a client-selected role.
    requireResponseData(
      await signUp(registrationSchema.parse(actionInput(input))),
    );
    return { ok: true, data: { redirectTo: "/sign-in?registered=1" } };
  } catch (error) {
    return { ok: false, error: normalizeHttpError(error).toJSON() };
  }
}
export async function signOutAction(): Promise<ActionResult<AuthNavigation>> {
  // No backend logout/revocation endpoint. Clearing this cookie does not invalidate a copied JWT.
  await deleteSession();
  return { ok: true, data: { redirectTo: "/sign-in" } };
}
export async function changePasswordAction(
  input: unknown,
): Promise<ActionResult<null>> {
  try {
    await authenticate();
    await changePassword(changePasswordSchema.parse(actionInput(input)));
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: normalizeHttpError(error).toJSON() };
  }
}

/** Admin-only session introspection, also used by the admin BFF. No library CRUD endpoint is implied. */
export async function getAdminSessionAction(): Promise<
  ActionResult<CurrentUser>
> {
  try {
    return { ok: true, data: await authorizeRole("admin") };
  } catch (error) {
    return { ok: false, error: normalizeHttpError(error).toJSON() };
  }
}
