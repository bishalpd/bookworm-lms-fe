import { test, expect } from "@playwright/test";
import axios, {
  AxiosError,
  AxiosHeaders,
  CanceledError,
  type AxiosAdapter,
} from "axios";
import { z } from "zod";
import { createHttpRequest } from "../src/lib/http/http-request";
import { normalizeHttpError } from "../src/lib/http/http-error";
import { updateUserSchema } from "../src/features/users/users.schemas";
import { fixtureToken } from "./fixtures/tokens";

test("browser transport blocks external targets and emits one expiry event until reset", async () => {
  const previousAdapter = axios.defaults.adapter;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const events = new EventTarget();
  let notifications = 0;
  events.addEventListener("bookworm:auth-expired", () => notifications++);
  Object.defineProperty(globalThis, "window", {
    value: events,
    configurable: true,
  });
  axios.defaults.adapter = async (config) => {
    expect(config.baseURL).toBe("/api");
    expect(config.headers.has("Authorization")).toBe(false);
    throw new AxiosError("expired", "ERR_BAD_REQUEST", config, undefined, {
      status: 401,
      statusText: "Unauthorized",
      headers: {},
      config,
      data: {
        error: {
          status: 401,
          code: "UNAUTHENTICATED",
          message: "Please sign in to continue.",
          fields: [],
        },
      },
    });
  };
  try {
    const { browserHttp, resetAuthExpiryNotification } =
      await import("../src/lib/http/browser-client");
    resetAuthExpiryNotification();
    await expect(
      browserHttp.get("https://example.com/private"),
    ).rejects.toMatchObject({ code: "INVALID_TARGET" });
    await expect(
      browserHttp.get("/auth/me", {
        headers: { Authorization: "must-be-removed" },
      }),
    ).rejects.toMatchObject({ status: 401 });
    await expect(browserHttp.get("/auth/me")).rejects.toMatchObject({
      status: 401,
    });
    expect(notifications).toBe(1);
    resetAuthExpiryNotification();
    await expect(browserHttp.get("/auth/me")).rejects.toMatchObject({
      status: 401,
    });
    expect(notifications).toBe(2);
  } finally {
    axios.defaults.adapter = previousAdapter;
    if (previousWindow)
      Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("typed HTTP methods retain the response body, query, headers and encoding", async () => {
  const seen: {
    method?: string;
    url?: string;
    body: unknown;
    contentType: unknown;
  }[] = [];
  const adapter: AxiosAdapter = async (config) => {
    seen.push({
      method: config.method,
      url: config.url,
      body: config.data,
      contentType: config.headers.get("Content-Type"),
    });
    expect(config.params).toEqual({ page: 2 });
    expect(config.headers.get("X-Trace")).toBe("fictional");
    return {
      data: { success: true, data: { id: 3 } },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  const http = createHttpRequest(axios.create({ adapter }));
  const options = { params: { page: 2 }, headers: { "X-Trace": "fictional" } };
  expect(await http.get("/items", options)).toEqual({
    success: true,
    data: { id: 3 },
  });
  await http.post("/items", { name: "Example" }, options);
  await http.put("/items/3", { name: "Changed" }, options);
  await http.patch("/items/3", { name: "Patched" }, options);
  await http.delete("/items/3", { reason: "Example" }, options);
  await http.post(
    "/login",
    new URLSearchParams({ username: "fictional", password: "example&encoded" }),
    { ...options, contentType: "application/x-www-form-urlencoded" },
  );
  const multipart = new FormData();
  multipart.append("file", new Blob(["example"]), "example.txt");
  await http.post("/upload", multipart, {
    ...options,
    contentType: "multipart/form-data",
  });
  expect(seen.map((item) => item.method)).toEqual([
    "get",
    "post",
    "put",
    "patch",
    "delete",
    "post",
    "post",
  ]);
  expect(seen[5].body).toBe("username=fictional&password=example%26encoded");
  expect(seen[6].body).toBeInstanceOf(FormData);
});

test("errors preserve safe validation details and redact internal error data", async () => {
  for (const status of [400, 401, 403, 404, 409, 422, 500]) {
    const config = {
      headers: new AxiosHeaders(),
      data: { password: "must-not-escape" },
    };
    const error = normalizeHttpError(
      new AxiosError(
        "raw internal message",
        "ERR_BAD_RESPONSE",
        config,
        {},
        {
          status,
          statusText: "Error",
          headers: { Authorization: "secret" },
          config,
          data: {
            message: status === 500 ? "internal secret" : "Validation failed",
            data: [
              {
                field: "body.email",
                message: "Enter a valid email",
                input: "private",
              },
            ],
          },
        },
      ),
    );
    expect(error.status).toBe(status);
    expect(JSON.stringify(error)).not.toContain("secret");
    expect(JSON.stringify(error)).not.toContain("private");
    expect(JSON.stringify(error)).not.toContain("password");
    if (status === 422)
      expect(error.fields).toEqual([
        { field: "body.email", message: "Enter a valid email" },
      ]);
  }
  expect(
    normalizeHttpError(new AxiosError("offline", "ECONNREFUSED")).status,
  ).toBe(503);
  expect(
    normalizeHttpError(new AxiosError("timeout", "ECONNABORTED")).status,
  ).toBe(504);
  expect(normalizeHttpError(new CanceledError()).code).toBe("CANCELED");
  const controller = new AbortController();
  controller.abort();
  await expect(
    createHttpRequest(axios.create()).get("/unused", {
      signal: controller.signal,
    }),
  ).rejects.toMatchObject({ code: "CANCELED" });
  const badClient = axios.create({
    adapter: async (config) => ({
      data: { password: "must-not-escape" },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    }),
  });
  await expect(
    createHttpRequest(badClient).get("/example", {
      schema: z.object({ id: z.number() }),
    }),
  ).rejects.toMatchObject({ status: 502, code: "INVALID_RESPONSE" });
  expect(
    updateUserSchema.parse({
      name: "Reader Example",
      username: "reader_example",
      email: "reader@example.com",
      password: "",
    }).password,
  ).toBeUndefined();
});

test("BFF validates the session, isolates concurrent identities and sanitizes responses", async ({
  playwright,
}) => {
  const first = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3100",
    extraHTTPHeaders: { Cookie: `access_token=${fixtureToken("reader-a")}` },
  });
  const second = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3100",
    extraHTTPHeaders: { Cookie: `access_token=${fixtureToken("reader-b")}` },
  });
  try {
    const [a, b] = await Promise.all([
      first.get("/api/auth/me"),
      second.get("/api/auth/me"),
    ]);
    expect(a.status()).toBe(200);
    expect(b.status()).toBe(200);
    expect((await a.json()).data.name).toBe("Reader A");
    expect((await b.json()).data.name).toBe("Reader B");
    expect(await a.text()).not.toContain("unexpected_private_field");
    expect(a.headers()["cache-control"]).toContain("no-store");
    const noSession = await second.get("/api/auth/me", {
      headers: { Cookie: "" },
    });
    expect(noSession.status()).toBe(401);
    const expired = await first.get("/api/auth/me", {
      headers: { Cookie: `access_token=${fixtureToken("reader-a", -60)}` },
    });
    expect(expired.status()).toBe(401);
    expect(expired.headers()["set-cookie"]).toContain("Max-Age=0");
    const broken = await first.get("/api/auth/me", {
      headers: { Cookie: `access_token=${fixtureToken("broken")}` },
    });
    expect(broken.status()).toBe(500);
    expect(await broken.text()).not.toContain("secret");
    const invalid = await first.get("/api/auth/me", {
      headers: { Cookie: `access_token=${fixtureToken("invalid-shape")}` },
    });
    expect(invalid.status()).toBe(502);
    expect(await invalid.text()).not.toContain("hashed_password");
    const forbidden = await first.get("/api/auth/me", {
      headers: { Cookie: `access_token=${fixtureToken("forbidden")}` },
    });
    expect(forbidden.status()).toBe(403);
    expect((await forbidden.json()).error.message).toBe("Account is inactive");
  } finally {
    await first.dispose();
    await second.dispose();
  }
});
