import { expect, test, type Page } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
import {
  acquireMockBooks,
  returnMockLoan,
  seedMemberLibrary,
} from "../src/mocks/member-library";
import { createAppStore } from "../src/stores/app-store";
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const messages: string[] = [];
  errors.set(page, messages);
  page.on("pageerror", (error) => messages.push(error.message));
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: "http://127.0.0.1:3100",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.clock.setFixedTime(new Date("2026-12-14T06:29:00Z"));
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page) ?? []).toEqual([]);
});
test("mock borrowing rejects conflicts, other members and repeated returns", () => {
  const state = seedMemberLibrary(2);
  const acquired = acquireMockBooks(
    state,
    2,
    [9, 9, 10],
    "2026-12-14T06:29:00Z",
  );
  expect(acquired.loans.at(-1)?.books).toHaveLength(2);
  expect(acquired.loans.at(-1)?.dueDate).toBe("Not available in preview");
  expect(() => acquireMockBooks(acquired, 2, [9], "now")).toThrow(
    "no longer available",
  );
  expect(() => acquireMockBooks(state, 2, [], "now")).toThrow("at least one");
  expect(() => acquireMockBooks(state, 2, [999], "now")).toThrow(
    "no longer available",
  );
  expect(() => returnMockLoan(state, 3, 1, "now")).toThrow(
    "not available for return",
  );
  const returned = returnMockLoan(state, 2, 1, "2026-12-14T06:29:00Z");
  expect(returned.loans.find((loan) => loan.id === 1)?.status).toBe("returned");
  expect(
    returned.inventory
      .filter((book) => [1, 2].includes(book.id))
      .every((book) => book.availability === "Available"),
  ).toBe(true);
  expect(() => returnMockLoan(returned, 2, 1, "now")).toThrow(
    "not available for return",
  );
  expect(state.inventory[0].availability).toBe("Borrowed");
  const store = createAppStore();
  store
    .getState()
    .setUser({ id: 2, name: "Reader", role: { id: 2, name: "member" } });
  store.getState().toggleCart(2, 9);
  expect(store.getState().memberCart.ids).toEqual([9]);
  expect(store.persist.getOptions().partialize?.(store.getState())).toEqual({
    catalogTab: "borrowed",
  });
  store.getState().setUser({
    id: 3,
    name: "Another Reader",
    role: { id: 2, name: "member" },
  });
  expect(store.getState().memberCart.ids).toEqual([]);
});
test("member dashboard and navigation match reference structure", async ({
  page,
}) => {
  await page.goto("/member/dashboard");
  await expect(
    page.getByRole("img", { name: "8 borrowed books, 5 returned books" }),
  ).toBeVisible();
  await expect(
    page.getByText("Fictional Reader", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".member-brand-strip")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/visual/member-dashboard.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Your Returned Book List" }).click();
  await expect(page).toHaveURL(/tab=returned/);
  await expect(page.locator(".management-table tbody tr")).toHaveCount(5);
  await expect(
    page.getByRole("link", { name: "Catalog", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});
test("inventory selection, cancellation, cart removal and acquisition refresh related screens", async ({
  page,
}) => {
  await page.goto("/member/books");
  const acquire = page.getByRole("button", { name: "Acquire", exact: true });
  await expect(acquire).toBeDisabled();
  await expect(page.getByRole("checkbox")).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/visual/member-inventory.png",
    fullPage: true,
  });
  const ninth = page.getByRole("checkbox", { name: /\(9\) to cart/ });
  await ninth.check();
  await page.getByRole("checkbox", { name: /\(10\) to cart/ }).check();
  const search = page.getByRole("textbox", {
    name: "Search by ID or Type",
    exact: true,
  });
  await search.fill("12");
  await expect(page.locator(".management-table tbody tr")).toHaveCount(1);
  await search.fill("");
  await expect(ninth).toBeChecked();
  await acquire.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("02 Books", { exact: true })).toBeVisible();
  await expect(
    dialog.getByText("Not available in preview", { exact: true }),
  ).toBeVisible();
  await dialog.screenshot({ path: "test-results/visual/member-acquire.png" });
  await dialog.getByRole("button", { name: "CANCEL", exact: true }).click();
  await expect(ninth).toBeChecked();
  await acquire.click();
  await dialog.getByRole("button", { name: /Remove .*\(10\)/ }).click();
  await expect(dialog.getByText("01 Books", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: /Remove .*\(9\)/ }).click();
  await expect(
    dialog.getByRole("button", { name: "CONFIRM", exact: true }),
  ).toBeDisabled();
  await expect(dialog.getByText("No books selected.")).toBeVisible();
  await dialog.getByRole("button", { name: "CANCEL", exact: true }).click();
  await ninth.check();
  await acquire.click();
  await dialog
    .getByRole("button", { name: "CONFIRM", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(dialog).not.toBeVisible();
  await expect(acquire).toBeDisabled();
  await expect(page.getByRole("checkbox")).toHaveCount(3);
  await page.getByRole("link", { name: "Catalog", exact: true }).click();
  await expect(page.locator(".management-table tbody tr")).toHaveCount(5);
  await expect(
    page.getByRole("button", { name: "Return borrowing 10", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "9 borrowed books, 5 returned books" }),
  ).toBeVisible();
});
test("return confirmation updates inventory, historical list and dashboard without duplicate submissions", async ({
  page,
}) => {
  await page.goto("/member/catalog");
  await expect(page.locator(".management-table tbody tr")).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/visual/member-borrowed.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Return borrowing 1", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("tbody tr")).toHaveCount(2);
  await dialog.screenshot({ path: "test-results/visual/member-return.png" });
  await dialog.getByRole("button", { name: "CANCEL", exact: true }).click();
  await expect(page.locator(".management-table tbody tr")).toHaveCount(4);
  await page
    .getByRole("button", { name: "Return borrowing 1", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "RETURN", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".management-table tbody tr")).toHaveCount(3);
  await page.getByRole("link", { name: "Returned Books", exact: true }).click();
  await expect(page.locator(".management-table tbody tr")).toHaveCount(6);
  await expect(
    page.getByRole("button", { name: /^Return borrowing/ }),
  ).toHaveCount(0);
  await page.screenshot({
    path: "test-results/visual/member-returned.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "View returned borrowing 1", exact: true })
    .click();
  await dialog.screenshot({
    path: "test-results/visual/member-returned-details.png",
  });
  await expect(
    dialog.getByRole("button", { name: "RETURN", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", {
      name: "View returned borrowing 1",
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole("textbox", { name: "Search by ID", exact: true })
    .fill("999");
  await expect(page.getByText("No returned books found.")).toBeVisible();
  await page.getByRole("link", { name: "Books", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(6);
  await page.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "6 borrowed books, 7 returned books" }),
  ).toBeVisible();
});
test("member records use verified identity and never survive logout or account switching", async ({
  page,
}) => {
  await page.goto("/member/catalog");
  await expect(
    page.locator(".management-table tbody tr td:nth-child(2)"),
  ).toHaveText(["002", "002", "002", "002"]);
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("reader-a"),
      url: "http://127.0.0.1:3100",
      httpOnly: true,
    },
  ]);
  await page.goto("/member/catalog");
  await expect(page.getByText("Reader A", { exact: true })).toBeVisible();
  await expect(
    page.locator(".management-table tbody tr td:nth-child(2)"),
  ).toHaveText(["003", "003", "003", "003"]);
  await page.getByRole("link", { name: "Books", exact: true }).click();
  await page.getByRole("checkbox", { name: /\(9\) to cart/ }).check();
  await page.getByRole("button", { name: "Log Out", exact: true }).click();
  await expect(page).toHaveURL(/sign-in/);
  const storage = await page.evaluate(
    () => JSON.parse(localStorage.getItem("bookworm-ui") ?? "{}").state,
  );
  expect(storage).toEqual({ catalogTab: "borrowed" });
});
for (const width of [768, 390])
  test(`member screens and dialogs fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["dashboard", "catalog", "books"]) {
      await page.goto(`/member/${route}`);
      if (route === "dashboard")
        await expect(
          page.getByRole("img", { name: /borrowed books, .*returned books/ }),
        ).toBeVisible();
      else {
        await expect(
          page.locator(".management-table tbody tr").first(),
        ).toBeVisible();
        if (route === "catalog")
          await page
            .getByRole("button", { name: "Return borrowing 1", exact: true })
            .click();
        else {
          await page.getByRole("checkbox", { name: /\(9\) to cart/ }).check();
          await page
            .getByRole("button", { name: "Acquire", exact: true })
            .click();
        }
        await expect(
          page.getByRole("dialog").getByRole("button", {
            name: route === "catalog" ? "RETURN" : "CONFIRM",
            exact: true,
          }),
        ).toBeInViewport();
      }
      const dimensions = await page.evaluate(() => ({
        viewport: innerWidth,
        document: document.documentElement.scrollWidth,
        outside: [...document.body.querySelectorAll("*")]
          .filter(
            (element) => element.getBoundingClientRect().right > innerWidth + 1,
          )
          .slice(-12)
          .map((element) => ({
            tag: element.tagName,
            className:
              typeof element.className === "string" ? element.className : "svg",
            right: element.getBoundingClientRect().right,
            overflow: getComputedStyle(element).overflow,
            parent: element.parentElement?.className,
          })),
        panels: [
          ...document.querySelectorAll(
            ".member-content,.member-branded-area,.page-header,.page-tools,.loan-footer,.loan-summary,.loan-actions,.member-brand-strip",
          ),
        ].map((element) => ({
          className: element.className,
          right: element.getBoundingClientRect().right,
          width: element.getBoundingClientRect().width,
        })),
      }));
      expect(
        dimensions.document <= dimensions.viewport,
        JSON.stringify(dimensions),
      ).toBeTruthy();
      await page.screenshot({
        path: `test-results/visual/member-${route}-${width}.png`,
        fullPage: true,
      });
    }
  });
