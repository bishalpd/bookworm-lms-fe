import { test, expect } from "@playwright/test";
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
test("member APIs enforce authorization, branch/category filters, pages and borrowing payloads", async ({
  context,
}) => {
  const request = context.request;
  const first = await request.get("/api/member/books?branch_id=1&page_size=2");
  expect(first.status()).toBe(200);
  expect(first.headers()["cache-control"]).toContain("no-store");
  const one = await first.json();
  expect(one.total).toBe(13);
  expect(one.items).toHaveLength(2);
  const two = await (
    await request.get("/api/member/books?branch_id=1&page=2&page_size=2")
  ).json();
  expect(two.items[0].id).not.toBe(one.items[0].id);
  const poetry = await (
    await request.get("/api/member/books?branch_id=1&category_id=2")
  ).json();
  expect(
    poetry.items.every((row: { category_id: number }) => row.category_id === 2),
  ).toBeTruthy();
  expect(
    (await (await request.get("/api/member/books?branch_id=2")).json()).total,
  ).toBe(2);
  expect(
    (
      await (
        await request.get("/api/member/books?branch_id=1&search=Robin")
      ).json()
    ).total,
  ).toBe(13);
  expect((await request.get("/api/member/books")).status()).toBe(422);
  expect((await request.get("/api/member/books?branch_id=0")).status()).toBe(
    422,
  );
  expect(
    (await request.get("/api/member/books?branch_id=1&page_size=101")).status(),
  ).toBe(422);
  expect(
    (
      await (
        await request.get("/api/member/branches?page=2&page_size=20")
      ).json()
    ).items,
  ).toHaveLength(5);
  expect(
    (await (await request.get("/api/member/categories?search=Poetry")).json())
      .items[0].name,
  ).toBe("Poetry");
  const input = { branch_id: 1, book_ids: [1013] };
  expect(
    (await request.post("/api/member/borrowings", { data: input })).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/member/borrowings", {
        headers: origin,
        data: { ...input, member_id: 100 },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/member/borrowings", {
        headers: origin,
        data: { ...input, book_ids: [1013, 1013] },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/member/borrowings", {
        headers: origin,
        data: { ...input, book_ids: [] },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/member/borrowings", {
        headers: origin,
        data: { ...input, book_ids: [1004] },
      })
    ).status(),
  ).toBe(409);
  const saved = await request.post("/api/member/borrowings", {
    headers: origin,
    data: input,
  });
  expect(saved.status()).toBe(201);
  expect((await saved.json()).due_at).toBe("2027-01-10T12:00:00Z");
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  expect((await request.get("/api/member/books?branch_id=1")).status()).toBe(
    403,
  );
  await context.clearCookies();
  expect((await request.get("/api/member/branches")).status()).toBe(401);
});
test("live member inventory filters, selects across pages, changes branches and confirms acquisition", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/member/books");
  await expect(
    page.getByText("Choose a library branch to browse books."),
  ).toBeVisible();
  const branch = page.getByRole("combobox", { name: "Library Branch" });
  await branch.click();
  await page.getByText("Central Library", { exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Branch Book 01 Robin Blake", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Add Branch Book 04 (1004) to cart" }),
  ).toBeDisabled();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/visual/member-live-books.png",
    fullPage: true,
  });
  await page
    .getByRole("checkbox", { name: "Add Branch Book 01 (1001) to cart" })
    .check();
  await page.locator(".ant-pagination-next button").click();
  await page
    .getByRole("checkbox", { name: "Add Branch Book 11 (1011) to cart" })
    .check();
  await expect(
    page.getByText("2 books selected", { exact: true }),
  ).toBeVisible();
  const search = page.getByRole("textbox", {
    name: "Search books or authors...",
  });
  await search.fill("Branch Book 01");
  await expect(page.getByText("1 records", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Add Branch Book 01 (1001) to cart" }),
  ).toBeChecked();
  await page.getByRole("combobox", { name: "Categories" }).click();
  await page.getByText("Poetry", { exact: true }).click();
  await expect(
    page.getByText("No books found.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("2 books selected", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Acquire List (2)", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("Branch Book 11", { exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "CANCEL", exact: true }).click();
  await expect(
    page.getByText("2 books selected", { exact: true }),
  ).toBeVisible();
  await branch.click();
  await page.getByText("Riverside Library", { exact: true }).click();
  await expect(
    page.getByText("0 books selected", { exact: true }),
  ).toBeVisible();
  await branch.click();
  await page.getByText("Central Library", { exact: true }).click();
  await search.fill("");
  await page.getByRole("combobox", { name: "Categories" }).click();
  await page.getByText("Fiction", { exact: true }).last().click();
  await expect(
    page.getByRole("checkbox", { name: "Add Branch Book 01 (1001) to cart" }),
  ).toBeVisible();
  await page
    .getByRole("checkbox", { name: "Add Branch Book 01 (1001) to cart" })
    .check();
  await page
    .getByRole("checkbox", { name: "Add Branch Book 03 (1003) to cart" })
    .check();
  await page.getByRole("button", { name: "ACQUIRE", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Remove Branch Book 03 (1003)" })
    .click();
  let mutations = 0;
  page.on("request", (request) => {
    if (
      request.url().endsWith("/api/member/borrowings") &&
      request.method() === "POST"
    )
      mutations++;
  });
  await page.route("**/api/member/borrowings", (route) =>
    route.fulfill({
      status: 409,
      json: {
        error: {
          status: 409,
          code: "HTTP_409",
          message: "A selected book is no longer available at this library",
          fields: [],
        },
      },
    }),
  );
  await dialog
    .getByRole("button", { name: "CONFIRM", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(
    dialog.getByText("A selected book is no longer available at this library"),
  ).toBeVisible();
  await expect(
    dialog.getByText("Branch Book 01", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/member/borrowings");
  await dialog
    .getByRole("button", { name: "CONFIRM", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(
    page.getByRole("heading", { name: "Books acquired", exact: true }),
  ).toBeVisible();
  await expect(dialog.getByText("BR-TEST-", { exact: false })).toBeVisible();
  expect(mutations).toBe(2);
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
  await expect(
    page.getByText("0 books selected", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/visual/member-live-books-after-acquisition.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(branch).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBeTruthy();
});
test("member library and book searches debounce and option lists paginate", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/member/books");
  const branch = page.getByRole("combobox", { name: "Library Branch" });
  await branch.click();
  await page.getByRole("button", { name: "Load more", exact: true }).click();
  await branch.fill("Library 25");
  await page.getByText("Library 25", { exact: true }).click();
  await expect(
    page.getByText("No books found.", { exact: true }),
  ).toBeVisible();
  await branch.click();
  await branch.fill("Central");
  await page.getByText("Central Library", { exact: true }).click();
  await expect(page.getByText("13 records", { exact: true })).toBeVisible();
  const requests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/member/books")
      requests.push(url.searchParams.get("search") ?? "");
  });
  await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2030-01-01T00:00:01Z"));
  const search = page.getByRole("textbox", {
    name: "Search books or authors...",
  });
  await search.fill("R");
  await page.clock.runFor(200);
  await search.fill("Ro");
  await page.clock.runFor(200);
  await search.fill("Robin");
  await page.clock.runFor(349);
  expect(requests).not.toContain("Robin");
  expect(requests).not.toContain("R");
  expect(requests).not.toContain("Ro");
  await page.clock.runFor(1);
  await expect.poll(() => requests.includes("Robin")).toBeTruthy();
});

test("failed inventory load preserves branch and offers retry", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.route("**/api/member/books?**", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: {
          status: 503,
          code: "SERVER_ERROR",
          message: "Inventory temporarily unavailable",
          fields: [],
        },
      },
    }),
  );
  await page.goto("/member/books");
  await page.getByRole("combobox", { name: "Library Branch" }).click();
  await page.getByText("Central Library", { exact: true }).click();
  await expect(
    page.getByText("Inventory temporarily unavailable", { exact: true }),
  ).toBeVisible();
  await page.unroute("**/api/member/books?**");
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText("13 records", { exact: true })).toBeVisible();
  await expect(
    page.locator("#main").getByText("Central Library", { exact: true }),
  ).toBeVisible();
});
