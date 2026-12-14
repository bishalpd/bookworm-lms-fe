import { NextResponse } from "next/server";
import { authenticate } from "@/lib/auth/authorization";
import { dashboardForRole } from "@/lib/auth/roles";
import { deleteSession } from "@/lib/auth/session";
import { normalizeHttpError } from "@/lib/http/http-error";
import { routeError } from "@/lib/http/route-response";
export const dynamic = "force-dynamic";
export async function GET() {
  // A cross-site GET must not be able to log out a valid user. Verify before deleting anything.
  const result = await authenticate()
    .then((user) => ({ user, error: null }))
    .catch((error) => ({ user: null, error: normalizeHttpError(error) }));
  if (result.error && result.error.status !== 401)
    return routeError(result.error);
  if (!result.user) await deleteSession();
  const target = result.user
    ? (dashboardForRole(result.user.role.name) ?? "/access-denied")
    : "/sign-in";
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: target },
  });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Cookie");
  return response;
}
