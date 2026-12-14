import { expect, test } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";
test.beforeEach(async ({ page }) => {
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
test("dashboard and shell visual verification", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("heading", { name: "BookWorm Admins" }),
  ).toBeVisible();
  await expect(page.getByText("0012", { exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/visual/dashboard.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Users", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Users", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});
test("user CRUD, search, validation, cancellation and modal screenshots", async ({
  page,
}) => {
  await page.goto("/admin/users");
  await expect(
    page.getByRole("cell", { name: "Jamie Parker", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/visual/users.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Add User", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.screenshot({ path: "test-results/visual/add-user.png" });
  await dialog.getByRole("button", { name: "ADD", exact: true }).click();
  await expect(dialog.getByText("Enter a name")).toBeVisible();
  await dialog.getByLabel("Name", { exact: true }).fill("Leslie Rowan");
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("leslie.rowan@example.com");
  await dialog.getByLabel("Username", { exact: true }).fill("leslie_rowan");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("FictionalPass123!");
  await dialog.getByRole("button", { name: "ADD", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("textbox", { name: "Search by ID or Name" })
    .fill("Leslie");
  await expect(
    page.getByRole("cell", { name: "Leslie Rowan", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Jamie Parker", exact: true }),
  ).not.toBeVisible();
  await page
    .getByRole("button", { name: "Edit Leslie Rowan", exact: true })
    .click();
  await expect(dialog.getByLabel("Password", { exact: true })).toHaveValue("");
  await dialog.screenshot({ path: "test-results/visual/update-user.png" });
  await dialog.getByLabel("Name", { exact: true }).fill("Leslie Rowan Updated");
  await dialog.getByRole("button", { name: "UPDATE", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByRole("button", { name: "View Leslie Rowan Updated", exact: true })
    .click();
  await expect(dialog).not.toContainText("Password");
  await expect(dialog).not.toContainText("FictionalPass123!");
  await dialog.screenshot({ path: "test-results/visual/view-user.png" });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", {
      name: "View Leslie Rowan Updated",
      exact: true,
    }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Delete Leslie Rowan Updated", exact: true })
    .click();
  await dialog.screenshot({ path: "test-results/visual/delete-user.png" });
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("cell", { name: "Leslie Rowan Updated", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Delete Leslie Rowan Updated", exact: true })
    .click();
  await dialog.getByRole("button", { name: "CONFIRM", exact: true }).click();
  await expect(page.getByText("No users found.")).toBeVisible();
});
test("failed mutation preserves form and duplicate data is rejected", async ({
  page,
}) => {
  await page.goto("/admin/users?fault=mutation");
  await page.getByRole("button", { name: "Add User", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Test Reader");
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("test.reader@example.com");
  await dialog.getByLabel("Username", { exact: true }).fill("test_reader");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("FictionalPass123!");
  await dialog.getByRole("button", { name: "ADD", exact: true }).click();
  await expect(
    dialog.getByText("Unable to save user. Your changes have been preserved."),
  ).toBeVisible();
  await expect(dialog.getByLabel("Name", { exact: true })).toHaveValue(
    "Test Reader",
  );
  await dialog.getByRole("button", { name: "CANCEL" }).click();
  await expect(dialog).not.toBeVisible();
  await page.goto("/admin/users");
  await page
    .getByRole("button", { name: "Edit Jamie Parker", exact: true })
    .click();
  await dialog
    .getByLabel("Email", { exact: true })
    .fill("taylor.reed@example.com");
  await dialog.getByRole("button", { name: "UPDATE", exact: true }).click();
  await expect(
    dialog.getByText("Email or username already exists"),
  ).toBeVisible();
  await expect(dialog.getByLabel("Email", { exact: true })).toHaveValue(
    "taylor.reed@example.com",
  );
});
test("load failure, retry, empty search, small viewport and logout", async ({
  page,
}) => {
  await page.goto("/admin/users?fault=load");
  await expect(
    page.getByRole("alert").filter({ hasText: "Unable to load users" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("cell", { name: "Jamie Parker", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search by ID or Name" })
    .fill("no such reader");
  await expect(page.getByText("No users found.")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Add User", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeInViewport();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: "ADD", exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: "test-results/visual/mobile-modal.png" });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Log Out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome Back !!" }),
  ).toBeVisible();
});
