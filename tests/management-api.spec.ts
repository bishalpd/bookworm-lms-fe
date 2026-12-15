import { test, expect } from "@playwright/test";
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
for (const resource of ["users", "branches"] as const) {
  test(`${resource} authenticated CRUD, search, safe details and origin checks`, async ({
    context,
  }) => {
    const request = context.request;
    const path = `/api/admin/${resource}`;
    const origin = { Origin: "http://127.0.0.1:3100" };
    const input =
      resource === "users"
        ? {
            name: "Contract Reader",
            username: "contract_reader",
            email: "contract@example.com",
            password: "FictionalPassword123!",
          }
        : {
            name: "Contract Branch",
            contact_no: "00123456789",
            location: "Fictional Lane",
          };
    expect((await request.post(path, { data: input })).status()).toBe(403);
    const created = await request.post(path, { headers: origin, data: input });
    expect(created.status()).toBe(201);
    const record = await created.json();
    const second = await context.request.post(path, {
      headers: origin,
      data: {
        ...input,
        name: "Second Contract",
        ...(resource === "users"
          ? { username: "second_contract", email: "second@example.com" }
          : {}),
      },
    });
    expect(second.status()).toBe(201);
    const all = await (await context.request.get(path)).json();
    expect(all.items).toHaveLength(2);
    expect(all.total).toBe(2);
    const firstPage = await (
      await request.get(`${path}?page=1&page_size=1`)
    ).json();
    const secondPage = await (
      await request.get(`${path}?page=2&page_size=1`)
    ).json();
    expect(firstPage.items).toHaveLength(1);
    expect(secondPage.items).toHaveLength(1);
    expect(firstPage.items[0].id).not.toBe(secondPage.items[0].id);
    expect(firstPage.total_pages).toBe(2);
    expect((await request.get(`${path}?page=0`)).status()).toBe(422);
    expect((await request.get(`${path}?page_size=101`)).status()).toBe(422);

    expect(record).not.toHaveProperty("password");
    const detail = await request.get(`${path}/${record.id}`);
    expect((await detail.json()).creator.name).toBe("Alex Morgan");
    expect(await detail.text()).not.toContain("hashed_password");
    const duplicate = await request.post(path, {
      headers: origin,
      data: input,
    });
    expect(duplicate.status()).toBe(409);
    expect(
      (
        await request.patch(`${path}/${record.id}`, {
          headers: origin,
          data: { ...input, password: undefined, name: "Updated Contract" },
        })
      ).status(),
    ).toBe(200);
    expect(
      (await (await request.get(`${path}?search=Updated`)).json()).items.some(
        (row: { id: number }) => row.id === record.id,
      ),
    ).toBeTruthy();
    expect(
      (
        await request.delete(`${path}/${record.id}`, {
          headers: { Origin: "https://wrong.example" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await request.delete(`${path}/${record.id}`, { headers: origin })
      ).status(),
    ).toBe(200);
    expect(
      (await (await request.get(path)).json()).items.some(
        (row: { id: number }) => row.id === record.id,
      ),
    ).toBeFalsy();
  });
}
test("member cannot use management handlers", async ({ context }) => {
  const request = context.request;
  await context.addCookies([
    {
      name: "access_token",
      value: fixtureToken("member-reader"),
      url: "http://127.0.0.1:3100",
    },
  ]);
  expect((await request.get("/api/admin/users")).status()).toBe(403);
  expect((await request.get("/api/admin/branches")).status()).toBe(403);
});
test("live management screens create, view and update", async ({ page }) => {
  test.skip(
    process.env.BOOKWORM_E2E_LIVE !== "1",
    "Requires live management mode",
  );
  for (const resource of ["users", "branches"]) {
    await page.goto(`/admin/${resource}`);
    const noun = resource === "users" ? "User" : "Branch";
    await page
      .getByRole("button", { name: `Add ${noun}`, exact: true })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name", { exact: true }).fill(`Screen ${noun}`);
    if (resource === "users") {
      await dialog
        .getByLabel("Email", { exact: true })
        .fill("screen@example.com");
      await dialog
        .getByLabel("Username", { exact: true })
        .fill("screen_reader");
      await dialog
        .getByLabel("Password", { exact: true })
        .fill("FictionalPassword123!");
    } else {
      await dialog
        .getByLabel("Contact No", { exact: true })
        .fill("00123456789");
      await dialog
        .getByLabel("Location", { exact: true })
        .fill("Fictional Lane");
    }
    await dialog.getByRole("button", { name: "ADD", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await page
      .getByRole("button", { name: `View Screen ${noun}`, exact: true })
      .click();
    await expect(
      page.getByRole("dialog").getByText("Alex Morgan", { exact: false }),
    ).toBeVisible();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "CLOSE", exact: true })
      .click();
    await page
      .getByRole("button", { name: `Edit Screen ${noun}`, exact: true })
      .click();
    if (resource === "users")
      await expect(dialog.getByLabel("Password", { exact: true })).toHaveValue(
        "",
      );
    await dialog
      .getByLabel("Name", { exact: true })
      .fill(`Updated Screen ${noun}`);
    await dialog.getByRole("button", { name: "UPDATE", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: `Updated Screen ${noun}`, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: `Delete Updated Screen ${noun}`,
        exact: true,
      })
      .click();
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: `Updated Screen ${noun}`, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: `Delete Updated Screen ${noun}`,
        exact: true,
      })
      .click();
    await dialog.getByRole("button", { name: "CONFIRM", exact: true }).click();
    await expect(
      page.getByRole("cell", { name: `Updated Screen ${noun}`, exact: true }),
    ).not.toBeVisible();
    await page.screenshot({ path: `test-results/visual/live-${resource}.png` });
  }
});

for (const resource of ["users", "branches"] as const) {
  test(`${resource} table uses backend pages, debounces search and recovers after deleting last row`, async ({
    page,
    context,
  }) => {
    test.skip(process.env.BOOKWORM_E2E_LIVE !== "1", "Requires live mode");
    const path = `/api/admin/${resource}`;
    const origin = { Origin: "http://127.0.0.1:3100" };
    for (let i = 0; i < 11; i++) {
      const input =
        resource === "users"
          ? {
              name: `Paged users ${i}`,
              username: `paged_reader_${i}`,
              email: `paged${i}@example.com`,
              password: "FictionalPassword123!",
            }
          : {
              name: `Paged branches ${i}`,
              contact_no: "00123456789",
              location: "Test Lane",
            };
      expect(
        (
          await context.request.post(path, { headers: origin, data: input })
        ).status(),
      ).toBe(201);
    }
    await page.goto(`/admin/${resource}`);
    const search = page.getByRole("textbox", { name: "Search by ID or Name" });
    await search.fill(`Paged ${resource}`);
    await expect(page.getByText("11 records", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 0`, exact: true }),
    ).toBeVisible();
    await page.locator(".ant-pagination-next button").click();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 10`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 0`, exact: true }),
    ).not.toBeVisible();
    await search.fill(`Paged ${resource} 0`);
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 0`, exact: true }),
    ).toBeVisible();
    await search.fill(`Paged ${resource}`);
    await expect(page.getByText("11 records", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 1`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 10`, exact: true }),
    ).not.toBeVisible();
    await page.locator(".ant-pagination-next button").click();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 10`, exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: `Delete Paged ${resource} 10`, exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "CONFIRM", exact: true })
      .click();
    await expect(
      page.getByRole("cell", { name: `Paged ${resource} 0`, exact: true }),
    ).toBeVisible();
    const requests: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname === path)
        requests.push(url.searchParams.get("search") ?? "");
    });
    await page.clock.install({ time: new Date("2030-01-01T00:00:00Z") });
    await page.clock.pauseAt(new Date("2030-01-01T00:00:01Z"));
    await page.clock.runFor(350);
    await search.fill("P");
    await expect(search).toHaveValue("P");
    await page.clock.runFor(200);
    expect(requests).not.toContain("P");
    await search.fill("Pa");
    await page.clock.runFor(200);
    expect(requests).not.toContain("Pa");
    await search.fill("Pag");
    await expect(search).toHaveValue("Pag");
    await page.clock.runFor(349);
    expect(requests).not.toContain("Pag");
    await page.clock.runFor(1);
    await expect.poll(() => requests.includes("Pag")).toBeTruthy();
    expect(requests).not.toContain("P");
    expect(requests).not.toContain("Pa");
    expect(requests.filter((value) => value === "Pag")).toHaveLength(1);
  });
}
