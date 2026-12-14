import { test, expect, type Page } from "@playwright/test";
import { fixtureToken } from "./fixtures/tokens";

async function fillSignIn(
  page: Page,
  identifier: string,
  password = "FictionalPassword123!",
) {
  await page.goto("/sign-in");
  await page
    .getByRole("textbox", { name: "Username or email", exact: true })
    .fill(identifier);
  await page.getByLabel("Password", { exact: true }).fill(password);
}
const isActionResponse = (response: import("@playwright/test").Response) =>
  response.request().method() === "POST" &&
  !!response.request().headers()["next-action"];

test("member sign in sets a private expiring cookie, trusts /me role and exposes no token", async ({
  page,
  request,
}) => {
  await fillSignIn(page, "reader@example.com");
  const responsePromise = page.waitForResponse(isActionResponse);
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  const response = await responsePromise;
  await expect(page).toHaveURL(/\/member\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Member Dashboard" }),
  ).toBeVisible();
  await expect(
    page.getByText("Fictional Reader", { exact: true }),
  ).toBeVisible();
  const cookie = (await page.context().cookies()).find(
    (cookie) => cookie.name === "access_token",
  );
  expect(cookie).toBeDefined();
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.secure).toBe(false);
  expect(cookie?.sameSite).toBe("Lax");
  expect(cookie?.path).toBe("/");
  expect(cookie?.domain).toBe("127.0.0.1");
  const claims = JSON.parse(
    Buffer.from(cookie!.value.split(".")[1], "base64url").toString(),
  );
  expect(claims.role).toBe("admin"); // Deliberate misleading fixture claim; /me says member.
  expect(Math.abs(cookie!.expires - claims.exp)).toBeLessThan(2);
  expect(await response.text()).not.toContain(cookie!.value);
  expect(await response.text()).not.toContain("FictionalPassword123!");
  expect(await page.evaluate(() => document.cookie)).not.toContain(
    "access_token",
  );
  const storage = await page.evaluate(() => ({
    local: { ...localStorage },
    session: { ...sessionStorage },
  }));
  expect(storage.session).toEqual({});
  expect(Object.keys(storage.local)).toEqual(["bookworm-ui"]);
  expect(JSON.parse(storage.local["bookworm-ui"]).state).toEqual({
    catalogTab: "borrowed",
  });
  expect(JSON.stringify(storage)).not.toContain(cookie!.value);
  expect(JSON.stringify(storage)).not.toContain("FictionalPassword123!");
  const currentUser = await page.request.get("/api/auth/me");
  expect(Object.keys((await currentUser.json()).data).sort()).toEqual([
    "id",
    "name",
    "role",
  ]);
  expect(await currentUser.text()).not.toContain(cookie!.value);
  const state = await request.get("http://127.0.0.1:8101/__test/state");
  expect((await state.json()).loginKeys.sort()).toEqual([
    "password",
    "username",
  ]);
  expect((await state.json()).loginContentType).toContain(
    "application/x-www-form-urlencoded",
  );
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/member\/dashboard$/);
});

test("admin redirection, role restriction, logout and protection after logout", async ({
  page,
}) => {
  await fillSignIn(page, "admin_reader");
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "BookWorm Admins" }),
  ).toBeVisible();
  await expect(
    page.getByText("Alex Morgan", { exact: true }).first(),
  ).toBeVisible();
  await page.goto("/member/dashboard");
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.getByRole("button", { name: "Log Out", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === "access_token",
    ),
  ).toBe(false);
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);
});

test("missing, expired and invalid tokens cannot open protected pages", async ({
  page,
}) => {
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/sign-in$/);
  for (const token of [
    fixtureToken("admin-reader", -60),
    "not-a-valid-token",
  ]) {
    await page.context().addCookies([
      {
        name: "access_token",
        value: token,
        url: "http://127.0.0.1:3100",
        httpOnly: true,
      },
    ]);
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/sign-in$/);
    const me = await page.request.get("/api/auth/me");
    expect(me.status()).toBe(401);
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === "access_token",
      ),
    ).toBe(false);
  }
});

test("invalid credentials, failed post-login verification and unsupported roles clear new sessions", async ({
  page,
}) => {
  for (const [identifier, password, message] of [
    ["admin_reader", "wrong-password", "Invalid username or password"],
    [
      "session_failure",
      "FictionalPassword123!",
      "Invalid or expired access token",
    ],
    [
      "unsupported_role",
      "FictionalPassword123!",
      "Your account does not have access to this application.",
    ],
  ]) {
    await fillSignIn(page, identifier, password);
    await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
    await expect(page.locator(".auth-message-error")).toContainText(message);
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(
      (await page.context().cookies()).some(
        (cookie) => cookie.name === "access_token",
      ),
    ).toBe(false);
  }
});

test("registration redirects with feedback, strips confirmation, and handles duplicates", async ({
  page,
  request,
}) => {
  await page.goto("/sign-up");
  await page
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("New Fictional Reader");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("new.reader@example.com");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("new_reader");
  await page
    .getByLabel("Password", { exact: true })
    .fill("FictionalPassword123!");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("FictionalPassword123!");
  const resultPromise = page.waitForResponse(isActionResponse);
  await page.getByRole("button", { name: "SIGN UP", exact: true }).click();
  const result = await resultPromise;
  await expect(page).toHaveURL(/\/sign-in\?registered=1$/);
  await expect(page.getByRole("status")).toContainText("Account created");
  expect(await result.text()).not.toContain("FictionalPassword123!");
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === "access_token",
    ),
  ).toBe(false);
  const state = await request.get("http://127.0.0.1:8101/__test/state");
  expect((await state.json()).registrationKeys.sort()).toEqual([
    "email",
    "name",
    "password",
    "username",
  ]);
  // The account created by public registration is always a member.
  await fillSignIn(page, "new_reader");
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  await expect(page).toHaveURL(/\/member\/dashboard$/);
  await page.getByRole("button", { name: "Log Out", exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/sign-up");
  await page
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Duplicate Reader");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("new.reader@example.com");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("another_reader");
  await page
    .getByLabel("Password", { exact: true })
    .fill("FictionalPassword123!");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("FictionalPassword123!");
  await page.getByRole("button", { name: "SIGN UP", exact: true }).click();
  await expect(page.locator(".auth-message-error")).toContainText(
    "Email or username already exists",
  );
  await expect(
    page.getByRole("textbox", { name: "Username", exact: true }),
  ).toHaveValue("another_reader");
});

test("server validation rejects bypassed client inputs and cross-origin action requests", async ({
  page,
  request,
}) => {
  await fillSignIn(page, "invalid_reader", "wrong");
  const responsePromise = page.waitForResponse(isActionResponse);
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  const response = await responsePromise;
  const actionId = response.request().headers()["next-action"];
  const before = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  const invalid = await page.request.post("/sign-in", {
    headers: {
      "Next-Action": actionId,
      Origin: "http://127.0.0.1:3100",
      "Content-Type": "text/plain;charset=UTF-8",
    },
    data: JSON.stringify([{ username: "", password: "" }]),
  });
  expect(await invalid.text()).toContain("Enter your username or email");
  const after = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  expect(after.logins).toBe(before.logins);
  const csrf = await page.request.post("/sign-in", {
    headers: {
      "Next-Action": actionId,
      Origin: "https://untrusted.example",
      "Content-Type": "text/plain;charset=UTF-8",
    },
    data: JSON.stringify([
      { username: "admin_reader", password: "FictionalPassword123!" },
    ]),
  });
  expect(csrf.status()).toBeGreaterThanOrEqual(400);
  expect(
    (await page.context().cookies()).some(
      (cookie) => cookie.name === "access_token",
    ),
  ).toBe(false);
});

test("duplicate synchronous submissions cause one backend login", async ({
  page,
  request,
}) => {
  await fillSignIn(page, "member_reader");
  const before = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  await page.locator("form").evaluate((form) => {
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
    form.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  });
  await expect(page).toHaveURL(/\/member\/dashboard$/);
  const after = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  expect(after.logins - before.logins).toBe(1);
});

test("server registration validation rejects invalid data and strips privileged fields", async ({
  page,
  request,
}) => {
  await page.goto("/sign-up");
  await page
    .getByRole("textbox", { name: "Name", exact: true })
    .fill("Duplicate Reader");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("admin@example.com");
  await page
    .getByRole("textbox", { name: "Username", exact: true })
    .fill("admin_reader");
  await page
    .getByLabel("Password", { exact: true })
    .fill("FictionalPassword123!");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("FictionalPassword123!");
  const responsePromise = page.waitForResponse(isActionResponse);
  await page.getByRole("button", { name: "SIGN UP", exact: true }).click();
  const actionId = (await responsePromise).request().headers()["next-action"];
  const headers = {
    "Next-Action": actionId,
    Origin: "http://127.0.0.1:3100",
    "Content-Type": "text/plain;charset=UTF-8",
  };
  const before = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  const invalid = await page.request.post("/sign-up", {
    headers,
    data: JSON.stringify([
      { name: "", email: "bad", username: "!", password: "x" },
    ]),
  });
  expect(await invalid.text()).toContain("VALIDATION_ERROR");
  const after = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  expect(after.registrations).toBe(before.registrations);
  const tampered = await page.request.post("/sign-up", {
    headers,
    data: JSON.stringify([
      {
        name: "Public Reader",
        email: "public.reader@example.com",
        username: "public_reader",
        password: "FictionalPassword123!",
        confirmPassword: "ignored",
        role: "admin",
        role_id: 1,
      },
    ]),
  });
  expect(await tampered.text()).toContain("/sign-in?registered=1");
  const state = await (
    await request.get("http://127.0.0.1:8101/__test/state")
  ).json();
  expect(state.registrationKeys.sort()).toEqual([
    "email",
    "name",
    "password",
    "username",
  ]);
  await fillSignIn(page, "public_reader");
  await page.getByRole("button", { name: "SIGN IN", exact: true }).click();
  await expect(page).toHaveURL(/\/member\/dashboard$/);
});
