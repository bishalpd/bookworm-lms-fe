import { expect, test } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader"),
      url: "http://127.0.0.1:3100",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
});
test("admin catalog provides server pages, global search, correct overdue rules and read-only details", async ({
  context,
}) => {
  const request = context.request;
  const firstResponse = await request.get("/api/admin/catalog?page_size=2");
  expect(firstResponse.status()).toBe(200);
  expect(firstResponse.headers()["cache-control"]).toContain("no-store");
  const first = await firstResponse.json();
  expect(first.items).toHaveLength(2);
  expect(first.total).toBe(20);
  const second = await (
    await request.get("/api/admin/catalog?page_size=2&page=2")
  ).json();
  expect(second.items[0].id).not.toBe(first.items[0].id);
  const overdue = await (
    await request.get("/api/admin/catalog?tab=overdue")
  ).json();
  expect(overdue.items.map((row: { id: number }) => row.id)).toEqual([
    302, 301,
  ]);
  const searched = await (
    await request.get("/api/admin/catalog?tab=overdue&search=BR-ADMIN-302")
  ).json();
  expect(searched.total).toBe(1);
  expect(searched.items[0].id).toBe(302);
  expect(
    (
      await (
        await request.get("/api/admin/catalog?tab=overdue&search=303")
      ).json()
    ).total,
  ).toBe(0);
  expect(
    (await (await request.get("/api/admin/catalog?search=303")).json()).items[0]
      .status,
  ).toBe("returned");
  const detail = await request.get("/api/admin/catalog/302");
  const record = await detail.json();
  expect(record.member_id).toBe(8);
  expect(record.items).toHaveLength(2);
  expect(await detail.text()).not.toContain("private_test_field");
  expect((await request.get("/api/admin/catalog/999999")).status()).toBe(404);
  for (const query of [
    "page=0",
    "page_size=101",
    "tab=returned",
    `search=${"x".repeat(101)}`,
  ])
    expect((await request.get(`/api/admin/catalog?${query}`)).status()).toBe(
      422,
    );
  expect(
    (await request.post("/api/admin/catalog/302", { data: {} })).status(),
  ).toBe(405);
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  for (const path of ["/api/admin/catalog", "/api/admin/catalog/101"])
    expect((await request.get(path)).status()).toBe(403);
  await context.clearCookies();
  expect((await request.get("/api/admin/catalog")).status()).toBe(401);
});
test("live admin catalog navigates pages/tabs and opens only read-only book details on desktop/mobile", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/admin/catalog");
  const borrowed = page.getByRole("button", {
    name: "Borrowed Books",
    exact: true,
  });
  const overdue = page.getByRole("button", {
    name: "Overdue Borrowers",
    exact: true,
  });
  await expect(borrowed).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("20 records", { exact: true })).toBeVisible();
  await page.locator(".ant-pagination-next button").click();
  await expect(
    page.getByRole("button", { name: "View borrowing 301", exact: true }),
  ).toBeVisible();
  const search = page.getByRole("textbox", { name: "Search by ID" });
  await search.fill("BR-ADMIN-301");
  await expect(page.getByText("1 records", { exact: true })).toBeVisible();
  await overdue.click();
  await expect(overdue).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "View borrowing 301", exact: true }),
  ).toBeVisible();
  await search.fill("");
  await expect(page.getByText("2 records", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "View borrowing 302", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("Admin Catalog Book 302-1", { exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByText("Admin Catalog Book 302-2", { exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /RETURN|DELETE|CONFIRM/ }),
  ).toHaveCount(0);
  await page.screenshot({
    path: "test-results/visual/admin-catalog-detail.png",
    fullPage: true,
  });
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.screenshot({
    path: "test-results/visual/admin-catalog-overdue.png",
    fullPage: true,
  });
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Overdue Borrowers", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "View borrowing 301", exact: true })
    .click();
  await expect(
    dialog.getByText("Admin Catalog Book 301-1", { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBeTruthy();
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
});
test("admin catalog debounces search and handles empty lists, read failures and detail retry", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/admin/catalog");
  await page
    .getByRole("button", { name: "Overdue Borrowers", exact: true })
    .click();
  await expect(page.getByText("2 records", { exact: true })).toBeVisible();
  await page.route("**/api/admin/catalog/301", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: {
          status: 503,
          code: "SERVER_ERROR",
          message: "Details temporarily unavailable",
          fields: [],
        },
      },
    }),
  );
  await page
    .getByRole("button", { name: "View borrowing 301", exact: true })
    .click();
  await expect(
    page.getByText("Details temporarily unavailable", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/admin/catalog/301");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByText("Admin Catalog Book 301-1", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "CLOSE", exact: true })
    .click();
  const search = page.getByRole("textbox", { name: "Search by ID" });
  await page.route("**/api/admin/catalog?**", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: {
          status: 503,
          code: "SERVER_ERROR",
          message: "Catalog temporarily unavailable",
          fields: [],
        },
      },
    }),
  );
  await search.fill("301");
  await expect(
    page.getByText("Catalog temporarily unavailable", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/admin/catalog?**");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText("1 records", { exact: true })).toBeVisible();
  await search.fill("Missing record");
  await expect(
    page.getByText("No overdue borrowing records found.", { exact: true }),
  ).toBeVisible();
  await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2030-01-01T00:00:01Z"));
  const searches: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/admin/catalog")
      searches.push(url.searchParams.get("search") ?? "");
  });
  await search.fill("3");
  await page.clock.runFor(200);
  await search.fill("30");
  await page.clock.runFor(200);
  await search.fill("302");
  await page.clock.runFor(349);
  expect(searches).not.toContain("3");
  expect(searches).not.toContain("30");
  expect(searches).not.toContain("302");
  await page.clock.runFor(1);
  await expect.poll(() => searches.includes("302")).toBeTruthy();
});
