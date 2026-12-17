import { expect, test } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
const origin = { Origin: "http://127.0.0.1:3100" };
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
test("catalog APIs paginate own outstanding/returned records, search globally by ID and return owned items", async ({
  context,
}) => {
  const request = context.request;
  const one = await (
    await request.get("/api/member/borrowings?page_size=2")
  ).json();
  expect(one.items).toHaveLength(2);
  expect(one.total).toBe(15);
  const two = await (
    await request.get("/api/member/borrowings?page_size=2&page=2")
  ).json();
  expect(two.items[0].id).not.toBe(one.items[0].id);
  expect(
    (
      await (await request.get("/api/member/borrowings?tab=returned")).json()
    ).items.map((loan: { id: number }) => loan.id),
  ).toEqual([201, 102]);
  expect(
    (await (await request.get("/api/member/borrowings?search=101")).json())
      .items[0].id,
  ).toBe(101);
  expect(
    (await (await request.get("/api/member/borrowings?search=202")).json())
      .total,
  ).toBe(0);
  expect((await request.get("/api/member/borrowings/202")).status()).toBe(404);
  expect(
    (await request.get("/api/member/borrowings?search=BR-101")).status(),
  ).toBe(422);
  expect(
    (await request.get("/api/member/borrowings?page_size=101")).status(),
  ).toBe(422);
  const details = await request.get("/api/member/borrowings/201");
  expect(await details.text()).not.toContain("private_test_field");
  expect(
    (
      await request.post("/api/member/borrowings/105/return", {
        data: { item_ids: [1051] },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/member/borrowings/105/return", {
        headers: origin,
        data: { item_ids: [1051, 1051] },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/member/borrowings/105/return", {
        headers: origin,
        data: { item_ids: [1011] },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await request.post("/api/member/borrowings/202/return", {
        headers: origin,
        data: { item_ids: [2021] },
      })
    ).status(),
  ).toBe(404);
  const partial = await request.post("/api/member/borrowings/105/return", {
    headers: origin,
    data: { item_ids: [1051] },
  });
  expect(partial.status()).toBe(200);
  expect((await partial.json()).status).toBe("partially_returned");
  expect(
    (
      await (
        await request.get("/api/member/borrowings?tab=returned&search=105")
      ).json()
    ).total,
  ).toBe(1);
  expect(
    (
      await (
        await request.get("/api/member/borrowings?tab=borrowed&search=105")
      ).json()
    ).total,
  ).toBe(1);
  expect(
    (
      await request.post("/api/member/borrowings/105/return", {
        headers: origin,
        data: { item_ids: [1051] },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await (
        await request.post("/api/member/borrowings/105/return", {
          headers: origin,
          data: { item_ids: [1052] },
        })
      ).json()
    ).status,
  ).toBe("returned");
  expect(
    (
      await (
        await request.get("/api/member/borrowings?tab=borrowed&search=105")
      ).json()
    ).total,
  ).toBe(0);
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  expect((await request.get("/api/member/borrowings")).status()).toBe(403);
  await context.clearCookies();
  expect((await request.get("/api/member/borrowings")).status()).toBe(401);
});
test("live member catalog confirms partial/full returns, shows history and recovers after the last row", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/member/catalog");
  await page.locator(".ant-pagination-next button").click();
  await page.getByRole("textbox", { name: "Search by ID" }).fill("101");
  await expect(page.getByText("1 records", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Return borrowing 101", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("checkbox", {
      name: "Return Catalog Book 101-1 (item 1011)",
      exact: true,
    }),
  ).toBeChecked();
  await dialog.getByRole("button", { name: "CANCEL", exact: true }).click();
  await page
    .getByRole("button", { name: "Return borrowing 101", exact: true })
    .click();
  await dialog
    .getByRole("checkbox", {
      name: "Return Catalog Book 101-2 (item 1012)",
      exact: true,
    })
    .uncheck();
  await dialog
    .getByRole("button", { name: "RETURN", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("cell", { name: "1 Books", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Returned Books", exact: true }).click();
  await page
    .getByRole("button", { name: "View returned borrowing 101", exact: true })
    .click();
  await expect(
    dialog.getByText("Catalog Book 101-1", { exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByText("Catalog Book 101-2", { exact: true }),
  ).toHaveCount(0);
  await expect(
    dialog.getByText("Fictional Reader", { exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "RETURN", exact: true }),
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
  await page.getByRole("link", { name: "Borrowed Books", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Borrowed Books", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("textbox", { name: "Search by ID" }).fill("101");
  await page
    .getByRole("button", { name: "Return borrowing 101", exact: true })
    .click();
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await page.route("**/api/member/borrowings/101/return", (route) =>
    route.fulfill({
      status: 409,
      json: {
        error: {
          status: 409,
          code: "HTTP_409",
          message: "Return conflict; try again",
          fields: [],
        },
      },
    }),
  );
  await dialog.getByRole("button", { name: "RETURN", exact: true }).click();
  await expect(
    dialog.getByText("Return conflict; try again", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/member/borrowings/101/return");
  await dialog.getByRole("button", { name: "RETURN", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByText("No borrowed books found.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Search by ID" }).fill("");
  await expect(
    page.getByRole("button", { name: "Return borrowing 115", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/visual/member-catalog-borrowed.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Return borrowing 115", exact: true })
    .click();
  await expect(dialog.getByRole("checkbox").first()).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBeTruthy();
  await dialog.getByRole("button", { name: "CANCEL", exact: true }).click();
});
test("catalog search debounces and failed detail reads retry", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/member/catalog?tab=returned");
  await page.route("**/api/member/borrowings/201", (route) =>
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
    .getByRole("button", { name: "View returned borrowing 201", exact: true })
    .click();
  await expect(
    page.getByText("Details temporarily unavailable", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/member/borrowings/201");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByText("Catalog Book 201-1", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "CLOSE", exact: true }).click();
  await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2030-01-01T00:00:01Z"));
  const searches: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/member/borrowings")
      searches.push(url.searchParams.get("search") ?? "");
  });
  const search = page.getByRole("textbox", { name: "Search by ID" });
  await search.fill("2");
  await page.clock.runFor(200);
  await search.fill("20");
  await page.clock.runFor(200);
  await search.fill("201");
  await page.clock.runFor(349);
  expect(searches).not.toContain("2");
  expect(searches).not.toContain("20");
  expect(searches).not.toContain("201");
  await page.clock.runFor(1);
  await expect.poll(() => searches.includes("201")).toBeTruthy();
});
