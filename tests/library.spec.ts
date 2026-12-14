import { expect, test } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
import { createAppStore } from "../src/stores/app-store";

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  test
    .info()
    .annotations.push({
      type: "runtime-errors",
      description: JSON.stringify(errors),
    });
  // Check real runtime errors, including hydration failures, independently of visible UI assertions.
  page.on("close", () => expect(errors).toEqual([]));
  await page.context().addCookies([
    {
      name: "access_token",
      value: fixtureToken("admin-reader"),
      url: "http://127.0.0.1:3100",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.clock.setFixedTime(new Date("2026-12-14T06:29:00Z"));
});
test("store instances isolate identity and reject persisted identity", () => {
  const first = createAppStore();
  const second = createAppStore();
  first.getState().setUser({
    id: 1,
    name: "Fictional Reader",
    role: { id: 1, name: "admin" },
  });
  expect(second.getState().user).toBeNull();
  const merged = first.persist
    .getOptions()
    .merge?.(
      { user: { id: 999 }, access_token: "untrusted", catalogTab: "overdue" },
      first.getState(),
    );
  expect(merged?.user?.id).toBe(1);
  expect(merged?.catalogTab).toBe("overdue");
  const persisted = first.persist.getOptions().partialize?.(first.getState());
  expect(persisted).toEqual({ catalogTab: "borrowed" });
  first.getState().reset();
  expect(first.getState().user).toBeNull();
});
for (const noun of ["Book", "Branch"] as const) {
  test(`${noun} CRUD, validation, search, cancellation and screenshots`, async ({
    page,
  }) => {
    const path = noun === "Book" ? "books" : "branches";
    await page.goto(`/admin/${path}`);
    await expect(
      page.getByRole("heading", { name: `${noun} Management` }),
    ).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page
        .locator("tbody tr")
        .first()
        .evaluate((row) => row.getBoundingClientRect().height),
    ).toBeLessThan(70);
    await page.screenshot({
      path: `test-results/visual/${path}.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", { name: `Add ${noun}`, exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.screenshot({
      path: `test-results/visual/add-${noun.toLowerCase()}.png`,
    });
    await dialog.getByRole("button", { name: "ADD", exact: true }).click();
    await expect(dialog.getByText("Enter name", { exact: true })).toBeVisible();
    await dialog.getByLabel("Name", { exact: true }).fill(`Fictional ${noun}`);
    if (noun === "Book") {
      await dialog.getByLabel("Author", { exact: true }).fill("Robin Blake");
      await dialog.getByLabel("Language", { exact: true }).fill("English");
      await dialog.getByLabel("Type", { exact: true }).fill("Preview");
      await dialog
        .getByLabel("Description", { exact: true })
        .fill("A fictional preview description.");
      await dialog.getByRole("button", { name: "ADD", exact: true }).click();
      await expect(
        dialog.getByText("Enter a positive integer quantity", { exact: true }),
      ).toBeVisible();
      await dialog.getByLabel("Quantity", { exact: true }).fill("3");
    } else {
      await dialog.getByLabel("Contact No", { exact: true }).fill("0400000012");
      await dialog
        .getByLabel("Location", { exact: true })
        .fill("Preview District");
    }
    await dialog.getByRole("button", { name: "ADD", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await page
      .getByRole("textbox", {
        name: `Search by ID or ${noun === "Book" ? "Type" : "Name"}`,
      })
      .fill(noun === "Book" ? "Preview" : "Fictional");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page
      .getByRole("button", { name: `Edit Fictional ${noun}`, exact: true })
      .click();
    await dialog.getByLabel("Name", { exact: true }).fill(`Updated ${noun}`);
    await dialog.screenshot({
      path: `test-results/visual/update-${noun.toLowerCase()}.png`,
    });
    await dialog.getByRole("button", { name: "UPDATE", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    if (noun === "Branch")
      await page
        .getByRole("textbox", { name: "Search by ID or Name" })
        .fill("Updated");
    await page
      .getByRole("button", { name: `View Updated ${noun}`, exact: true })
      .click();
    await expect(
      dialog.getByText(`Updated ${noun}`, { exact: true }),
    ).toBeVisible();
    if (noun === "Branch")
      await expect(
        dialog.getByText("0400000012", { exact: true }),
      ).toBeVisible();
    await dialog.screenshot({
      path: `test-results/visual/view-${noun.toLowerCase()}.png`,
    });
    await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
    await page
      .getByRole("button", { name: `Delete Updated ${noun}`, exact: true })
      .click();
    await dialog.screenshot({
      path: `test-results/visual/delete-${noun.toLowerCase()}.png`,
    });
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("cell", { name: `Updated ${noun}`, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: `Delete Updated ${noun}`, exact: true })
      .click();
    await dialog.getByRole("button", { name: "CONFIRM", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: `Updated ${noun}`, exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText(`No ${noun.toLowerCase()}s found.`, { exact: true }),
    ).toBeVisible();
  });
}
test("catalog tabs, detail summary, persistence and logout", async ({
  page,
}) => {
  await page.goto("/admin/catalog");
  await expect(page.locator("tbody tr")).toHaveCount(12);
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page
      .locator("tbody tr")
      .first()
      .evaluate((row) => row.getBoundingClientRect().height),
  ).toBeLessThan(70);
  await page.screenshot({
    path: "test-results/visual/catalog.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "View borrowing 1", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("tbody tr")).toHaveCount(4);
  await expect(dialog.getByText("04 Books", { exact: true })).toBeVisible();
  await dialog.screenshot({ path: "test-results/visual/loan-details.png" });
  await dialog.getByRole("button", { name: "CLOSE", exact: true }).click();
  await page
    .getByRole("button", { name: "Overdue Borrowers", exact: true })
    .click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(
    page.getByRole("button", { name: "Overdue Borrowers", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({
    path: "test-results/visual/overdue.png",
    fullPage: true,
  });
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Overdue Borrowers", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("bookworm-ui") ?? "{}"),
  );
  expect(stored.state).toEqual({ catalogTab: "overdue" });
  await page
    .getByRole("textbox", { name: "Search by ID", exact: true })
    .fill("999");
  await expect(page.getByText("No borrowing records found.")).toBeVisible();
  await page.getByRole("button", { name: "Log Out", exact: true }).click();
  await expect(page).toHaveURL(/sign-in/);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("bookworm-ui") ?? "{}").state,
    ),
  ).toEqual({ catalogTab: "borrowed" });
});
test("new screens and dialogs stay usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["books", "branches", "catalog"]) {
    await page.goto(`/admin/${path}`);
    await expect(page.locator("tbody tr").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    if (path === "catalog")
      await page
        .getByRole("button", { name: "View borrowing 1", exact: true })
        .click();
    else
      await page
        .getByRole("button", {
          name: path === "books" ? "Add Book" : "Add Branch",
          exact: true,
        })
        .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("button", {
        name: path === "catalog" ? "CLOSE" : "ADD",
        exact: true,
      }),
    ).toBeInViewport();
    await page.screenshot({
      path: `test-results/visual/${path}-mobile.png`,
      fullPage: true,
    });
    await page.keyboard.press("Escape");
  }
});
