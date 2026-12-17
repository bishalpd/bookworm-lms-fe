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
test("admin dashboard validates limits, strips extra fields and enforces role", async ({
  context,
}) => {
  const response = await context.request.get("/api/admin/dashboard");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const data = await response.json();
  expect(data.summary.total_books).toBe(45);
  expect(data.borrowing_statistics.currently_borrowed_books).toBe(30);
  expect(data).not.toHaveProperty("private_test_field");
  expect(
    (
      await (
        await context.request.get("/api/admin/dashboard?admin_limit=1")
      ).json()
    ).admins,
  ).toHaveLength(1);
  for (const query of ["admin_limit=0", "branch_limit=51", "overdue_limit=abc"])
    expect(
      (await context.request.get(`/api/admin/dashboard?${query}`)).status(),
    ).toBe(422);
  expect(
    (await context.request.post("/api/admin/dashboard", { data: {} })).status(),
  ).toBe(405);
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  expect((await context.request.get("/api/admin/dashboard")).status()).toBe(
    403,
  );
  await context.clearCookies();
  expect((await context.request.get("/api/admin/dashboard")).status()).toBe(
    401,
  );
});
test("live admin dashboard renders real metrics, statuses, failures and empty results", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("img", { name: "30 borrowed books, 70 returned books" }),
  ).toBeVisible();
  await expect(
    page.locator(".stat-card").filter({ hasText: "Total Book Count" }),
  ).toContainText("45");
  await expect(
    page.getByText("Dashboard Reader", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Inactive", { exact: true })).toBeVisible();
  await page.screenshot({
    path: "artifacts/admin-dashboard-live.png",
    fullPage: true,
  });
  await page.route("**/api/admin/dashboard", (route) =>
    route.fulfill({ status: 503, json: { message: "Dashboard unavailable" } }),
  );
  await page.reload();
  await expect(page.getByRole("button", { name: /try again/i })).toBeVisible();
  await page.unroute("**/api/admin/dashboard");
  await page.getByRole("button", { name: /try again/i }).click();
  await expect(
    page.getByText("Dashboard Reader", { exact: true }),
  ).toBeVisible();
  await page.route("**/api/admin/dashboard", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    for (const key of Object.keys(data.summary)) data.summary[key] = 0;
    for (const key of Object.keys(data.borrowing_statistics))
      data.borrowing_statistics[key] = 0;
    data.admins = [];
    data.branches = [];
    data.overdue_borrowers = [];
    await route.fulfill({ json: data });
  });
  await page.reload();
  await expect(page.getByText("No overdue borrowers.")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "0 borrowed books, 0 returned books" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
