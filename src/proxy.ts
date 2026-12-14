import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE } from "@/lib/auth/cookie-name";

/** Optimistic UX check only. Server guards independently verify every protected operation. */
export function proxy(request: NextRequest) {
  // Actions must reach their own guards and return typed 401/403 failures, not page redirects.
  if (request.headers.has("next-action")) return NextResponse.next();
  const protectedPage = /^\/(admin|member)(\/|$)/.test(
    request.nextUrl.pathname,
  );
  if (protectedPage && !request.cookies.get(ACCESS_COOKIE)?.value) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/sign-in";
    destination.search = "";
    // NextURL canonicalizes loopback hosts; retain the actual local browser hostname.
    // Never copy arbitrary Host or forwarded-host values into a redirect destination.
    if (
      destination.hostname === "localhost" &&
      /^127\.0\.0\.1(?::\d+)?$/.test(request.headers.get("host") ?? "")
    )
      destination.hostname = "127.0.0.1";
    return NextResponse.redirect(destination);
  }
  return NextResponse.next();
}
export const config = {
  // APIs perform their own checks. Exclude framework internals and public files of every extension.
  matcher: [
    "/((?!api(?:/|$)|_next(?:/|$)|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$|.*\\.[^/]+$).*)",
  ],
};
