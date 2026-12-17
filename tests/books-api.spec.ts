import { expect, test } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
const origin = { Origin: "http://127.0.0.1:3100" };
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
test("book API validates identity, fields, pagination, inventory and creator details", async ({
  context,
}) => {
  const request = context.request;
  const list = await (
    await request.get("/api/admin/books?page=1&page_size=2")
  ).json();
  expect(list.items).toHaveLength(2);
  expect(list.total).toBe(12);
  expect(list.items[0].is_available).toBe(true);
  expect(list.items[1].borrowed_quantity).toBe(1);
  const next = await (
    await request.get("/api/admin/books?page=2&page_size=2")
  ).json();
  expect(next.items[0].id).not.toBe(list.items[0].id);
  expect((await request.get("/api/admin/books?page_size=101")).status()).toBe(
    422,
  );
  const input = {
    name: "Contract Book",
    author_id: 1,
    category_id: 1,
    language: "English",
    description: null,
  };
  expect(
    (await request.post("/api/admin/books", { data: input })).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/admin/books", {
        headers: origin,
        data: { ...input, quantity: 4 },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/admin/books", {
        headers: origin,
        data: { ...input, author_id: 0 },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/admin/books", {
        headers: origin,
        data: { ...input, author_id: 9999 },
      })
    ).status(),
  ).toBe(404);
  const created = await request.post("/api/admin/books", {
    headers: origin,
    data: input,
  });
  expect(created.status()).toBe(201);
  const book = await created.json();
  expect(book.creator.name).toBe("Alex Morgan");
  const detail = await request.get(`/api/admin/books/${book.id}`);
  expect(await detail.text()).not.toContain("unexpected_private");
  expect(
    (
      await request.patch(`/api/admin/books/${book.id}`, {
        headers: origin,
        data: { ...input, name: "Updated Contract Book", category_id: 2 },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await (
        await request.get("/api/admin/books?search=Updated Contract Book")
      ).json()
    ).total,
  ).toBe(1);
  expect(
    (
      await request.delete(`/api/admin/books/${book.id}`, {
        headers: { Origin: "https://wrong.example" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.delete(`/api/admin/books/${book.id}`, { headers: origin })
    ).status(),
  ).toBe(200);
  expect(
    (
      await (
        await request.get("/api/admin/books?search=Updated Contract Book")
      ).json()
    ).total,
  ).toBe(0);
  const authors = await (
    await request.get("/api/admin/authors?page=2&page_size=20")
  ).json();
  expect(authors.items).toHaveLength(5);
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  for (const resource of ["books", "authors", "categories"])
    expect((await request.get(`/api/admin/${resource}`)).status()).toBe(403);
  await context.clearCookies();
  expect((await request.get("/api/admin/books")).status()).toBe(401);
});
test("live book screen uses real selects, debounced search, pagination and confirmed CRUD", async ({
  page,
}) => {
  test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
  await page.goto("/admin/books");
  await expect(
    page.getByRole("cell", { name: "Fixture Book 01", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("row")
      .filter({ hasText: "Fixture Book 01" })
      .getByRole("cell", { name: "Available", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("row")
      .filter({ hasText: "Fixture Book 03" })
      .getByRole("cell", { name: "Unavailable", exact: true }),
  ).toBeVisible();
  await page.locator(".ant-pagination-next button").click();
  await expect(
    page.getByRole("cell", { name: "Fixture Book 11", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add Book", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "ADD", exact: true }).click();
  await expect(dialog.getByText("Enter name", { exact: true })).toBeVisible();
  await dialog.getByLabel("Name", { exact: true }).fill("Screen Book");
  await dialog.getByLabel("Author", { exact: true }).click();
  await page.getByRole("button", { name: "Load more", exact: true }).click();
  await dialog.getByLabel("Author", { exact: true }).fill("Author 25");
  await page.getByText("Author 25", { exact: true }).click();
  await dialog.getByLabel("Type", { exact: true }).click();
  await page
    .locator(".ant-select-dropdown:visible")
    .getByText("Fiction", { exact: true })
    .click();
  await dialog.getByLabel("Language", { exact: true }).fill("English");
  await dialog
    .getByLabel("Description", { exact: true })
    .fill("Screen description");
  await expect(dialog.getByLabel("Quantity", { exact: true })).toHaveCount(0);
  await dialog.getByRole("button", { name: "ADD", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  const search = page.getByRole("textbox", { name: "Search by ID or Type" });
  await search.fill("Screen Book");
  await expect(page.getByText("1 records", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "View Screen Book", exact: true })
    .click();
  await expect(dialog.getByText("Author 25", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Alex Morgan", { exact: false })).toBeVisible();
  await page.screenshot({ path: "test-results/visual/live-book-detail.png" });
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit Screen Book", exact: true })
    .click();
  await expect(dialog.getByLabel("Name", { exact: true })).toHaveValue(
    "Screen Book",
  );
  await expect(dialog.getByText("Author 25", { exact: true })).toBeVisible();
  await dialog.getByLabel("Name", { exact: true }).fill("Screen Book Updated");
  await page.route("**/api/admin/books/*", (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({
          status: 409,
          json: {
            error: {
              status: 409,
              code: "HTTP_409",
              message: "Book data conflicts with an existing record",
              fields: [],
            },
          },
        })
      : route.continue(),
  );
  await dialog.getByRole("button", { name: "UPDATE", exact: true }).click();
  await expect(
    dialog.getByText("Book data conflicts with an existing record"),
  ).toBeVisible();
  await expect(dialog.getByLabel("Name", { exact: true })).toHaveValue(
    "Screen Book Updated",
  );
  await page.unroute("**/api/admin/books/*");
  await dialog.getByRole("button", { name: "UPDATE", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("button", { name: "Delete Screen Book Updated", exact: true })
    .click();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Screen Book Updated", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete Screen Book Updated", exact: true })
    .click();
  await dialog.getByRole("button", { name: "CONFIRM", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "Screen Book Updated", exact: true }),
  ).not.toBeVisible();
  await search.fill("");
  await expect(
    page.getByRole("cell", { name: "Fixture Book 01", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/visual/live-books.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
