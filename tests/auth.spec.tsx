import { expect, test } from "@playwright/test";
import {
  loginSchema,
  signUpSchema,
  toRegistrationInput,
} from "../src/features/auth/auth.schema";
import {
  authFieldErrors,
  performAuthSubmission,
} from "../src/features/auth/auth.submission";
import type {
  ActionResult,
  RegistrationInput,
  AuthNavigation,
} from "../src/features/auth/auth.types";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AuthButton,
  AuthFormError,
  AuthFormStatus,
} from "../src/features/auth/components/AuthControls";

test("auth loading, duplicate error and success feedback components are accessible", () => {
  const pending = renderToStaticMarkup(
    <AuthButton pending>SIGN IN</AuthButton>,
  );
  expect(pending).toContain('disabled=""');
  expect(pending).toContain('aria-busy="true"');
  const error = renderToStaticMarkup(
    <AuthFormError message="Email or username already exists" />,
  );
  expect(error).toContain('role="alert"');
  expect(error).toContain("Email or username already exists");
  const success = renderToStaticMarkup(
    <AuthFormStatus message="Your account has been created. You can now sign in." />,
  );
  expect(success).toContain('role="status"');
  expect(success).toContain("Your account has been created");
});

test("sign in validates the identifier and supports keyboard password visibility", async ({
  page,
}) => {
  const mutations: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") mutations.push(request.url());
  });
  await page.goto("/sign-in");
  await expect(page).toHaveTitle("Sign In | BookWorm");
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  await expect(page.getByText("Enter your username or email")).toBeVisible();
  await expect(page.getByText("Enter your password")).toBeVisible();
  const identifier = page.getByRole("textbox", {
    name: "Username or email",
    exact: true,
  });
  await expect(identifier).toBeFocused();
  await identifier.fill("invalid@example.com");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("FictionalPassword123!");
  await password.press("Tab");
  await expect(
    page.getByRole("button", { name: "Show password", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Space");
  await expect(password).toHaveAttribute("type", "text");
  await page
    .getByRole("button", { name: "Hide password", exact: true })
    .click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(identifier).toHaveAttribute("autocomplete", "username");
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  await expect(page.locator(".auth-message-error")).toContainText(
    "Invalid username or password",
  );
  expect(mutations).toHaveLength(1);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === "access_token",
    ),
  ).toBe(false);
  await page.getByRole("link", { name: "Sign Up", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-up$/);
});

test("sign up validates backend fields and frontend-only confirmation", async ({
  page,
}) => {
  await page.goto("/sign-up");
  await page.getByRole("button", { name: "SIGN UP", exact: true }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Fictional Reader");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("invalid");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("reader!");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password", { exact: true }).fill("different");
  await page.getByRole("button", { name: "SIGN UP", exact: true }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(
    page.getByText("Use letters, numbers or underscores only"),
  ).toBeVisible();
  await expect(page.getByText("Use 8–128 characters")).toBeVisible();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("ui.reader@example.com");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("fictional_reader");
  await page
    .getByLabel("Password", { exact: true })
    .fill("FictionalPassword123!");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("FictionalPassword123!");
  await page.getByRole("button", { name: "SIGN UP", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in\?registered=1$/);
  await expect(page.getByRole("status")).toContainText("Account created");
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await expect(page.getByText(/remember me|forgot password/i)).toHaveCount(0);
});

test("auth payloads, field errors and action results are prepared without simulated authentication", async () => {
  expect(
    loginSchema.parse({ username: " reader@example.com ", password: "x" })
      .username,
  ).toBe("reader@example.com");
  expect(
    loginSchema.safeParse({ username: "   ", password: "x" }).success,
  ).toBe(false);
  const values = {
    name: "Fictional Reader",
    email: "reader@example.com",
    username: "fictional_reader",
    password: "FictionalPassword123!",
    confirmPassword: "FictionalPassword123!",
    role: "admin",
  };
  expect(
    signUpSchema.safeParse({ ...values, confirmPassword: "different" }).success,
  ).toBe(false);
  const payload = toRegistrationInput(values);
  expect(Object.keys(payload).sort()).toEqual([
    "email",
    "name",
    "password",
    "username",
  ]);
  expect(await performAuthSubmission(undefined, payload)).toEqual({
    kind: "unavailable",
  });
  const duplicate = {
    status: 409,
    code: "HTTP_409",
    message: "Email or username already exists",
    fields: [],
  };
  expect(
    await performAuthSubmission(
      async () => ({ ok: false, error: duplicate }),
      payload,
    ),
  ).toEqual({ kind: "error", error: duplicate });
  expect(
    authFieldErrors(
      [
        { field: "body.email", message: "Email is invalid" },
        { field: "role", message: "Ignore unsupported field" },
      ],
      ["email", "username"],
    ),
  ).toEqual([{ name: "email", errors: ["Email is invalid"] }]);
  let received: RegistrationInput | undefined;
  let finish: ((result: ActionResult<AuthNavigation>) => void) | undefined;
  const submission = performAuthSubmission((input) => {
    received = input;
    return new Promise<ActionResult<AuthNavigation>>((resolve) => {
      finish = resolve;
    });
  }, payload);
  expect(received).toEqual(payload);
  // Test-only action result; application pages have no mock action or synthetic session.
  finish?.({
    ok: true,
    data: { redirectTo: "/sign-in?registered=1" },
  });
  expect(await submission).toEqual({
    kind: "success",
    navigation: { redirectTo: "/sign-in?registered=1" },
  });
});

for (const viewport of [
  { name: "desktop", width: 1440, height: 810 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
  { name: "small-mobile", width: 320, height: 568 },
]) {
  test(`auth pages fit ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    for (const route of ["sign-in", "sign-up"]) {
      await page.goto(`/${route}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator(".auth-brand")).toBeInViewport({ ratio: 1 });
      const formBounds = await page.locator(".auth-form-panel").boundingBox();
      const brandBounds = await page.locator(".auth-brand-panel").boundingBox();
      expect(formBounds).not.toBeNull();
      expect(brandBounds).not.toBeNull();
      if (viewport.width > 700)
        expect(
          route === "sign-in"
            ? formBounds!.x < brandBounds!.x
            : brandBounds!.x < formBounds!.x,
        ).toBeTruthy();
      else expect(brandBounds!.y).toBeGreaterThan(formBounds!.y);
      const button = page.getByRole("button", {
        name: route === "sign-in" ? "SIGN IN" : "SIGN UP",
        exact: true,
      });
      await button.scrollIntoViewIfNeeded();
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `test-results/visual/auth-${route}-${viewport.name}.png`,
        fullPage: true,
      });
    }
  });
}
