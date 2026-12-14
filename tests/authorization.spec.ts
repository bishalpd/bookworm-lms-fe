import { expect, test } from "@playwright/test";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { readFile } from "node:fs/promises";
import { proxy, config } from "../src/proxy";
import { fixtureToken } from "./fixtures/tokens";

const origin = "http://127.0.0.1:3100";
const protectedPages = [
  "/admin/dashboard",
  "/admin/catalog",
  "/admin/books",
  "/admin/users",
  "/admin/branches",
  "/member/dashboard",
  "/member/catalog",
  "/member/books",
];
test("proxy excludes static files and APIs and only checks cookie presence", () => {
  for (const path of [
    "/_next/static/chunk.js",
    "/_next/image?url=test",
    "/favicon.ico",
    "/images/logo.svg",
    "/assets/photo.webp",
    "/fonts/montserrat.woff2",
    "/robots.txt",
    "/sitemap.xml",
    "/download.pdf",
    "/api/auth/me",
    "/api/auth/clear-session",
    "/api/admin/session",
  ])
    expect(
      unstable_doesMiddlewareMatch({
        config,
        nextConfig: {},
        url: `${origin}${path}`,
      }),
    ).toBe(false);
  for (const path of protectedPages) {
    expect(
      unstable_doesMiddlewareMatch({
        config,
        nextConfig: {},
        url: `${origin}${path}`,
      }),
    ).toBe(true);
    const response = proxy(
      new NextRequest(`${origin}${path}?next=https://untrusted.example`, {
        headers: { host: "127.0.0.1:3100" },
      }),
    );
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!, origin).href).toBe(
      `${origin}/sign-in`,
    );
    const optimistic = proxy(
      new NextRequest(`${origin}${path}`, {
        headers: { Cookie: "access_token=unverified" },
      }),
    );
    expect(optimistic.headers.get("x-middleware-next")).toBe("1");
  }
  expect(
    proxy(
      new NextRequest(`${origin}/sign-in`, {
        headers: { Cookie: "access_token=unverified" },
      }),
    ).headers.get("x-middleware-next"),
  ).toBe("1");
  expect(
    proxy(
      new NextRequest(`${origin}/admin/users`, {
        method: "POST",
        headers: { "next-action": "arbitrary" },
      }),
    ).headers.get("x-middleware-next"),
  ).toBe("1");
});

test("direct requests without cookies redirect every protected page but APIs return 401", async ({
  request,
}) => {
  for (const path of protectedPages) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers().location, origin).href).toBe(
      `${origin}/sign-in`,
    );
  }
  const me = await request.get("/api/auth/me", { maxRedirects: 0 });
  expect(me.status()).toBe(401);
  expect(me.headers().location).toBeUndefined();
  const admin = await request.get("/api/admin/session", { maxRedirects: 0 });
  expect(admin.status()).toBe(401);
  expect(admin.headers().location).toBeUndefined();
});

test("verified sessions leave public auth pages for their actual authorized portal", async ({
  page,
}) => {
  for (const [subject, destination] of [
    ["admin-reader", "/admin/dashboard"],
    ["member-reader", "/member/dashboard"],
  ]) {
    await page.context().clearCookies();
    await page.context().addCookies([
      {
        name: "access_token",
        value: fixtureToken(subject),
        url: origin,
        httpOnly: true,
      },
    ]);
    for (const route of ["/sign-in", "/sign-up"]) {
      await page.goto(route);
      await expect(page).toHaveURL(`${origin}${destination}`);
    }
  }
});

test("invalid public and protected sessions clear cookies without redirect loops", async ({
  page,
}) => {
  for (const token of [
    "invalid-session",
    fixtureToken("admin-reader", -10),
    fixtureToken("forbidden"),
  ]) {
    for (const route of [
      "/sign-in",
      "/sign-up",
      "/admin/users",
      "/member/books",
    ]) {
      await page
        .context()
        .addCookies([
          { name: "access_token", value: token, url: origin, httpOnly: true },
        ]);
      await page.goto(route);
      await expect(page).toHaveURL(`${origin}/sign-in`);
      await expect(
        page.getByRole("button", { name: "SIGN IN", exact: true }),
      ).toBeVisible();
      expect(
        (await page.context().cookies()).some(
          (cookie) => cookie.name === "access_token",
        ),
      ).toBe(false);
    }
  }
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: origin,
      httpOnly: true,
    },
  ]);
  await page.goto("/api/auth/clear-session?next=https://untrusted.example");
  await expect(page).toHaveURL(`${origin}/member/dashboard`);
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === "access_token",
    ),
  ).toBe(true);
});

test("roles are enforced on every page and client-side navigation rechecks sessions", async ({
  page,
}) => {
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: origin,
      httpOnly: true,
    },
  ]);
  for (const path of protectedPages.filter((path) =>
    path.startsWith("/admin/"),
  )) {
    await page.goto(path);
    await expect(page).toHaveURL(`${origin}/member/dashboard`);
  }
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader"),
      url: origin,
      httpOnly: true,
    },
  ]);
  await page.goto("/admin/dashboard");
  await page.getByRole("link", { name: "Catalog", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Borrowed Books", exact: true }),
  ).toBeVisible();
  // The layout can be reused; the newly requested page still verifies the expired session.
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader", -10),
      url: origin,
      httpOnly: true,
    },
  ]);
  await page.getByRole("link", { name: "Branches", exact: true }).click();
  await expect(page).toHaveURL(`${origin}/sign-in`);
});

test("direct admin BFF and Server Action calls independently deny missing or member sessions", async ({
  request,
}) => {
  // Compile the action module on a public page. Action identifiers are not authorization secrets.
  await request.get("/access-denied");
  await request.get("/api/admin/session");
  const manifest = JSON.parse(
    await readFile(
      ".next-playwright/dev/server/server-reference-manifest.json",
      "utf8",
    ),
  ) as { node: Record<string, { exportedName: string }> };
  const actionId = Object.entries(manifest.node).find(
    ([, entry]) => entry.exportedName === "getAdminSessionAction",
  )?.[0];
  expect(actionId).toBeDefined();
  for (const [subject, status] of [
    [null, 401],
    ["member-reader", 403],
    ["admin-reader", 200],
  ] as const) {
    const cookie = subject ? `access_token=${fixtureToken(subject)}` : "";
    const bff = await request.get("/api/admin/session", {
      headers: { Cookie: cookie },
      maxRedirects: 0,
    });
    expect(bff.status()).toBe(status);
    expect(bff.headers().location).toBeUndefined();
    expect(bff.headers()["cache-control"]).toContain("no-store");
    const action = await request.post("/access-denied", {
      headers: {
        Cookie: cookie,
        Origin: origin,
        "Next-Action": actionId!,
        "Content-Type": "text/plain;charset=UTF-8",
      },
      data: "[]",
    });
    const result = await action.text();
    if (status === 200) {
      expect(result).toContain("Alex Morgan");
      expect(result).toContain('"ok":true');
    } else {
      expect(result).toContain(`"status":${status}`);
      expect(result).toContain('"ok":false');
      expect(result).not.toContain("Alex Morgan");
    }
  }
});
