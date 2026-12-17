import { handleAdminDashboard } from "./admin-dashboard.mjs";
// Isolated auth-contract fixture. Never uses real FastAPI credentials or records.
import { handleAdminCatalog } from "./admin-catalog.mjs";
import { handleMemberDashboard } from "./member-dashboard.mjs";
import { handleMemberCatalog } from "./member-catalog.mjs";
import { handleMemberInventory } from "./member-inventory.mjs";
import { handleBooks } from "./books.mjs";
import { createServer } from "node:http";
import { fixtureToken, verifyFixtureToken } from "./tokens.ts";
const users = new Map([
  [
    "admin-reader",
    {
      id: 1,
      name: "Alex Morgan",
      username: "admin_reader",
      email: "admin@example.com",
      role: { id: 1, name: "admin" },
    },
  ],
  [
    "member-reader",
    {
      id: 2,
      name: "Fictional Reader",
      username: "member_reader",
      email: "reader@example.com",
      role: { id: 2, name: "member" },
    },
  ],
  [
    "reader-a",
    {
      id: 3,
      name: "Reader A",
      username: "reader_a",
      email: "reader.a@example.com",
      role: { id: 2, name: "member" },
    },
  ],
  [
    "reader-b",
    {
      id: 4,
      name: "Reader B",
      username: "reader_b",
      email: "reader.b@example.com",
      role: { id: 2, name: "member" },
    },
  ],
  [
    "session-failure",
    {
      id: 5,
      name: "Session Failure",
      username: "session_failure",
      email: "failure@example.com",
      role: { id: 2, name: "member" },
    },
  ],
  [
    "unsupported",
    {
      id: 6,
      name: "Unsupported Role",
      username: "unsupported_role",
      email: "unsupported@example.com",
      role: { id: 3, name: "auditor" },
    },
  ],
]);
const statistics = {
  currentUserReads: 0,
  logins: 0,
  registrations: 0,
  registrationKeys: [],
  loginKeys: [],
  loginContentType: "",
};
const management = { users: new Map(), branches: new Map() };
let managementId = 100;
const server = createServer(async (request, response) => {
  response.setHeader("Content-Type", "application/json");
  const send = (status, message, data = null) =>
    response.writeHead(status).end(
      JSON.stringify({
        success: status < 400,
        status_code: status,
        message,
        data,
      }),
    );
  if (request.url === "/health") {
    response.end("{}");
    return;
  }
  if (request.url === "/__test/state") {
    response.end(JSON.stringify(statistics));
    return;
  }
  if (request.url === "/api/v1/auth/login" && request.method === "POST") {
    statistics.logins++;
    let body = "";
    for await (const chunk of request) body += chunk;
    statistics.loginContentType = request.headers["content-type"] ?? "";
    const params = new URLSearchParams(body);
    statistics.loginKeys = [...params.keys()];
    if (
      !statistics.loginContentType.startsWith(
        "application/x-www-form-urlencoded",
      )
    ) {
      send(422, "Incorrect login encoding");
      return;
    }
    const match = [...users.entries()].find(
      ([, user]) =>
        user.username === params.get("username") ||
        user.email === params.get("username"),
    );
    if (!match || params.get("password") !== "FictionalPassword123!") {
      send(401, "Invalid username or password");
      return;
    }
    // A short delay makes pending/duplicate submission behavior observable.
    await new Promise((resolve) => setTimeout(resolve, 120));
    send(200, "Login successful", {
      access_token: fixtureToken(match[0]),
      token_type: "bearer",
    });
    return;
  }
  if (request.url === "/api/v1/auth/register" && request.method === "POST") {
    statistics.registrations++;
    let body = "";
    for await (const chunk of request) body += chunk;
    let input;
    try {
      input = JSON.parse(body);
    } catch {
      send(422, "Validation failed");
      return;
    }
    statistics.registrationKeys = Object.keys(input);
    if (
      Object.keys(input).some(
        (key) => !["name", "email", "username", "password"].includes(key),
      )
    ) {
      send(422, "Unexpected registration field");
      return;
    }
    if (
      typeof input.name !== "string" ||
      input.name.length < 2 ||
      typeof input.email !== "string" ||
      !input.email.includes("@") ||
      typeof input.username !== "string" ||
      !/^[a-zA-Z0-9_]{3,50}$/.test(input.username) ||
      typeof input.password !== "string" ||
      input.password.length < 8
    ) {
      send(422, "Validation failed", [
        { field: "body.username", message: "Invalid registration data" },
      ]);
      return;
    }
    if (
      [...users.values()].some(
        (user) =>
          user.email === input.email || user.username === input.username,
      )
    ) {
      send(409, "Email or username already exists");
      return;
    }
    const user = {
      id: users.size + 1,
      name: input.name,
      email: input.email,
      username: input.username,
      role: { id: 2, name: "member" },
    };
    users.set(`registered-${input.username}`, user);
    send(201, "User registered successfully", {
      ...user,
      is_active: true,
      is_verified: false,
      created_at: "2026-12-14T00:00:00Z",
    });
    return;
  }
  if (handleAdminDashboard(request, send)) return;
  if (handleAdminCatalog(request, send)) return;
  if (handleMemberDashboard(request, send)) return;
  if (await handleMemberCatalog(request, send)) return;
  if (await handleMemberInventory(request, send)) return;
  if (await handleBooks(request, send)) return;
  const managementUrl = new URL(request.url, "http://127.0.0.1:8101");
  const route = managementUrl.pathname.match(
    /^\/api\/v1\/(users|branches)(?:\/(\d+))?$/,
  );
  if (route) {
    const subject = verifyFixtureToken(
      request.headers.authorization?.replace("Bearer ", ""),
    );
    if (subject !== "admin-reader") {
      send(subject ? 403 : 401, "Forbidden");
      return;
    }
    const [, module, rawId] = route;
    const records = management[module];
    const id = Number(rawId);
    if (request.method === "GET" && !rawId) {
      const search = (
        managementUrl.searchParams.get("search") ?? ""
      ).toLowerCase();
      const items = [...records.values()].filter(
        (row) =>
          row.is_active &&
          [row.id, row.name].some((value) =>
            String(value).toLowerCase().includes(search),
          ),
      );
      const page = Number(managementUrl.searchParams.get("page") ?? 1);
      const pageSize = Number(
        managementUrl.searchParams.get("page_size") ?? 10,
      );
      send(200, "OK", {
        items: items.slice((page - 1) * pageSize, page * pageSize),
        total: items.length,
        page,
        page_size: 1,
        total_pages: items.length,
      });
      return;
    }
    if (rawId && !records.has(id)) {
      send(404, "Not found");
      return;
    }
    if (request.method === "GET") {
      send(200, "OK", {
        ...records.get(id),
        hashed_password: "must-be-stripped",
      });
      return;
    }
    if (request.method === "DELETE") {
      records.get(id).is_active = false;
      send(200, "Deleted");
      return;
    }
    let body = "";
    for await (const chunk of request) body += chunk;
    const input = JSON.parse(body);
    if (
      [...records.values()].some(
        (row) => row.id !== id && row.name === input.name,
      )
    ) {
      send(409, "Name already exists");
      return;
    }
    const { password, ...safe } = input;
    if (request.method === "PATCH" && password === "") {
      send(422, "Blank password sent");
      return;
    }
    const record = {
      ...(records.get(id) ?? {}),
      ...safe,
      id: rawId ? id : ++managementId,
      is_active: true,
      is_verified: false,
      role: { id: 2, name: "member" },
      creator: { id: 1, name: "Alex Morgan", role: { id: 1, name: "admin" } },
      created_at: "2026-12-15T00:00:00Z",
      updated_at: "2026-12-15T00:00:00Z",
    };
    records.set(record.id, record);
    send(request.method === "POST" ? 201 : 200, "Saved", record);
    return;
  }
  if (request.url !== "/api/v1/auth/me") {
    send(404, "Not found");
    return;
  }
  statistics.currentUserReads++;
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (!subject || subject === "session-failure") {
    send(401, "Invalid or expired access token");
    return;
  }
  if (subject === "broken") {
    send(500, "Internal secret must not escape", {
      password: "fictional-secret",
    });
    return;
  }
  if (subject === "invalid-shape") {
    send(200, "OK", { hashed_password: "must-not-escape" });
    return;
  }
  if (subject === "forbidden") {
    send(403, "Account is inactive");
    return;
  }
  const user = users.get(subject);
  if (!user) {
    send(401, "Invalid or expired access token");
    return;
  }
  send(200, "User information retrieved successfully", {
    ...user,
    is_active: true,
    is_verified: false,
    created_at: "2026-12-14T00:00:00Z",
    unexpected_private_field: "must-be-stripped",
  });
});
server.listen(8101, "127.0.0.1");
process.on("SIGTERM", () => server.close());
