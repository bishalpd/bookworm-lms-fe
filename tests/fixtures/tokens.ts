import { createHmac, timingSafeEqual } from "node:crypto";
// Isolated fixture key, never used by the application or real FastAPI backend.
const fixtureKey = "bookworm-test-only-signing-key";
export function fixtureToken(subject: string, lifetime = 1800) {
  const now = Math.floor(Date.now() / 1000);
  const head = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  // Deliberately misleading role claim: the application must use /me instead.
  const payload = Buffer.from(
    JSON.stringify({
      sub: subject,
      iat: now,
      exp: now + lifetime,
      role: "admin",
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", fixtureKey)
    .update(`${head}.${payload}`)
    .digest("base64url");
  return `${head}.${payload}.${signature}`;
}
export function verifyFixtureToken(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const [head, payload, signature] = token.split(".");
    const expected = createHmac("sha256", fixtureKey)
      .update(`${head}.${payload}`)
      .digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return null;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof claims.sub === "string" && claims.exp > Date.now() / 1000
      ? claims.sub
      : null;
  } catch {
    return null;
  }
}
