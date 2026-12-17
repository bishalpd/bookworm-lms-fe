import { expect, test } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
test.beforeEach(async ({ context }) => {
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: "http://127.0.0.1:3100",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
});
test("member dashboard API returns safe book aggregates and enforces member identity", async ({
  context,
}) => {
  const request = context.request;
  const response = await request.get("/api/member/dashboard");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const data = await response.json();
  expect(data.total_borrowed_books).toBe(
    data.currently_borrowed_books + data.total_returned_books,
  );
  expect(data.total_borrowed_books).toBeGreaterThan(
    data.total_borrowing_transactions,
  );
  expect(data).not.toHaveProperty("private_test_field");
  expect(
    await (await request.get("/api/member/dashboard?member_id=3")).json(),
  ).toEqual(data);
  expect(
    (await request.post("/api/member/dashboard", { data: {} })).status(),
  ).toBe(405);
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("reader-b"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  const empty = await (await request.get("/api/member/dashboard")).json();
  expect(empty.total_borrowed_books).toBe(0);
  expect(empty.borrowed_percentage).toBe(0);
  expect(empty.returned_percentage).toBe(0);
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  expect((await request.get("/api/member/dashboard")).status()).toBe(403);
  await context.clearCookies();
  expect((await request.get("/api/member/dashboard")).status()).toBe(401);
});
test("live dashboard uses current book totals and refreshes after returns and acquisition", async ({
  page,
  context,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  const before = await (
    await context.request.get("/api/member/dashboard")
  ).json();
  await page.goto("/member/dashboard");
  await expect(
    page.getByRole("img", {
      name: `${before.currently_borrowed_books} borrowed books, ${before.total_returned_books} returned books`,
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      `Currently Borrowed Books: ${before.currently_borrowed_books}`,
      { exact: true },
    ),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/visual/member-live-dashboard.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: /Your Borrowed.*Book List/ }).click();
  await page
    .getByRole("button", { name: "Return borrowing 115", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("checkbox", {
      name: "Return Catalog Book 115-2 (item 1152)",
      exact: true,
    })
    .uncheck();
  await dialog.getByRole("button", { name: "RETURN", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(
    page.getByRole("img", {
      name: `${before.currently_borrowed_books - 1} borrowed books, ${before.total_returned_books + 1} returned books`,
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Books", exact: true }).click();
  await page.getByRole("combobox", { name: "Library Branch" }).click();
  await page
    .locator(".ant-select-dropdown:visible")
    .getByText("Central Library", { exact: true })
    .click();
  await page
    .getByRole("checkbox", {
      name: "Add Branch Book 01 (1001) to cart",
      exact: true,
    })
    .check();
  await page.getByRole("button", { name: "ACQUIRE", exact: true }).click();
  await dialog.getByRole("button", { name: "CONFIRM", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Books acquired", exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(
    page.getByRole("img", {
      name: `${before.currently_borrowed_books} borrowed books, ${before.total_returned_books + 1} returned books`,
      exact: true,
    }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBeTruthy();
  await page.getByRole("link", { name: /Your Returned.*Book List/ }).click();
  await expect(
    page.getByRole("button", {
      name: "View returned borrowing 115",
      exact: true,
    }),
  ).toBeVisible();
});
test("live dashboard retries errors, handles empty accounts and rejects invalid metric data", async ({
  page,
  context,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.route("**/api/member/dashboard", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: {
          status: 503,
          code: "SERVER_ERROR",
          message: "Dashboard temporarily unavailable",
          fields: [],
        },
      },
    }),
  );
  await page.goto("/member/dashboard");
  await expect(
    page.getByText("Dashboard temporarily unavailable", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/member/dashboard");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Member Dashboard", exact: true }),
  ).toBeVisible();
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("reader-b"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  await page.reload();
  await expect(
    page.getByRole("img", {
      name: "0 borrowed books, 0 returned books",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(
    "No borrowing activity yet.",
  );
  const data = await (
    await context.request.get("/api/member/dashboard")
  ).json();
  await page.route("**/api/member/dashboard", (route) =>
    route.fulfill({ json: { ...data, currently_borrowed_books: -1 } }),
  );
  await page.reload();
  await expect(
    page.getByText("The service returned an unexpected response.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", {
      name: "0 borrowed books, 0 returned books",
      exact: true,
    }),
  ).toHaveCount(0);
});
