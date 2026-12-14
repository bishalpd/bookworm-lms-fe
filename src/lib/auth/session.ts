import "server-only";
import { cookies } from "next/headers";
import { HttpError } from "@/lib/http/http-error";
import { ACCESS_COOKIE } from "./cookie-name";
/** Only accept a token returned by the backend login service. Claims set expiry, never permissions. */
export async function createSession(backendIssuedToken: string) {
  let exp: unknown;
  try {
    exp = JSON.parse(
      Buffer.from(backendIssuedToken.split(".")[1], "base64url").toString(),
    ).exp;
  } catch {
    /* reported without raw token */
  }
  if (
    typeof exp !== "number" ||
    !Number.isFinite(exp) ||
    exp <= Date.now() / 1000
  )
    throw new HttpError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "The service returned an invalid session expiry.",
      fields: [],
    });
  (await cookies()).set(ACCESS_COOKIE, backendIssuedToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(exp * 1000),
  });
}
export async function getAccessToken() {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}
export async function deleteSession() {
  (await cookies()).set(ACCESS_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  // Remove the previous preview cookie too; never read it as a live session.
  (await cookies()).set("bookworm_access", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
