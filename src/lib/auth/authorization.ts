import "server-only";
import { redirect, unstable_rethrow } from "next/navigation";
import {
  getCurrentUser,
  requireResponseData,
} from "@/services/auth/auth.server";
import { HttpError, normalizeHttpError } from "@/lib/http/http-error";
import { getAccessToken } from "./session";
import { dashboardForRole } from "./roles";
import { authBff } from "@/services/auth/auth.api";

// These are actual seeded database role names, not claims read from a JWT.
export type ApplicationRole = "admin" | "member";
export async function authenticate() {
  try {
    return requireResponseData(await getCurrentUser());
  } catch (error) {
    unstable_rethrow(error);
    const normalized = normalizeHttpError(error);
    if ([401, 403].includes(normalized.status))
      throw new HttpError({
        status: 401,
        code: "UNAUTHENTICATED",
        message: "Please sign in to continue.",
        fields: [],
      });
    throw normalized;
  }
}
/** Operation boundary: throws 401/403, never redirects a Route Handler or action. */
export async function authorizeRole(
  ...roles: [ApplicationRole, ...ApplicationRole[]]
) {
  const user = await authenticate();
  if (!roles.some((role) => role === user.role.name))
    throw new HttpError({
      status: 403,
      code: "FORBIDDEN",
      message: "You do not have permission to perform this action.",
      fields: [],
    });
  return user;
}
export async function requireAuth() {
  const user = await authenticate().catch((error) => {
    unstable_rethrow(error);
    if (normalizeHttpError(error).status === 401) return null;
    throw error;
  });
  if (!user) {
    // Rendering may only read cookies. A handler rechecks before clearing an invalid session.
    if (await getAccessToken()) redirect(`/api${authBff.clearSession}`);
    redirect("/sign-in");
  }
  return user;
}
export async function requireRole(
  ...roles: [ApplicationRole, ...ApplicationRole[]]
) {
  const user = await requireAuth();
  if (!roles.some((role) => role === user.role.name))
    redirect(dashboardForRole(user.role.name) ?? "/access-denied");
  return user;
}
/** Public auth pages redirect only after a successful backend verification. */
export async function redirectAuthenticatedUser() {
  if (!(await getAccessToken())) return;
  const user = await authenticate().catch((error) => {
    unstable_rethrow(error);
    if (normalizeHttpError(error).status === 401) return null;
    throw error;
  });
  if (!user) redirect(`/api${authBff.clearSession}`);
  redirect(dashboardForRole(user.role.name) ?? "/access-denied");
}
