import { verifyFixtureToken } from "./tokens.ts";
const timestamp = "2026-12-16T00:00:00Z";
const authorRows = Array.from({ length: 25 }, (_, index) => ({
  id: index + 1,
  name: `Author ${String(index + 1).padStart(2, "0")}`,
  is_active: true,
  created_at: timestamp,
  updated_at: timestamp,
}));
const categoryRows = [
  {
    id: 1,
    name: "Fiction",
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  },
  {
    id: 2,
    name: "Reference",
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
  },
];
const creator = { id: 1, name: "Alex Morgan", role: { id: 1, name: "admin" } };
let nextId = 600;
function record(id, name, available = false, borrowed = false) {
  return {
    id,
    name,
    author_id: 1,
    category_id: 1,
    author: { id: 1, name: "Author 01" },
    category: { id: 1, name: "Fiction" },
    language: "English",
    description: "Fictional test description",
    isbn: null,
    publication_year: null,
    publisher: null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
    created_by: 1,
    creator,
    total_quantity: available || borrowed ? 1 : 0,
    available_quantity: available ? 1 : 0,
    borrowed_quantity: borrowed ? 1 : 0,
    damaged_quantity: 0,
    lost_quantity: 0,
    withdrawn_quantity: 0,
    is_available: available,
  };
}
const books = new Map(
  Array.from({ length: 12 }, (_, index) => [
    501 + index,
    record(
      501 + index,
      `Fixture Book ${String(index + 1).padStart(2, "0")}`,
      index === 0,
      index === 1,
    ),
  ]),
);
export async function handleBooks(request, send) {
  const url = new URL(request.url, "http://127.0.0.1:8101");
  const match = url.pathname.match(
    /^\/api\/v1\/(books|authors|categories)(?:\/(\d+))?$/,
  );
  if (!match) return false;
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (!subject) {
    send(401, "Unauthenticated");
    return true;
  }
  const [, resource, rawId] = match;
  if (subject !== "admin-reader" && request.method !== "GET") {
    send(403, "Forbidden");
    return true;
  }
  const rows =
    resource === "books"
      ? [...books.values()]
      : resource === "authors"
        ? authorRows
        : categoryRows;
  const id = Number(rawId);
  const existing = rows.find((row) => row.id === id);
  if (request.method === "GET") {
    if (rawId) {
      send(
        existing ? 200 : 404,
        existing ? "OK" : "Not found",
        existing
          ? { ...existing, unexpected_private: "must-be-stripped" }
          : null,
      );
      return true;
    }
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    const filtered = rows.filter(
      (row) =>
        row.is_active &&
        [row.id, row.name, row.category?.name].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(search),
        ),
    );
    const page = Number(url.searchParams.get("page") ?? 1);
    const pageSize = Number(url.searchParams.get("page_size") ?? 10);
    send(200, "OK", {
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      total: filtered.length,
      page,
      page_size: pageSize,
      total_pages: Math.ceil(filtered.length / pageSize),
    });
    return true;
  }
  if (rawId && !existing) {
    send(404, "Book not found");
    return true;
  }
  if (request.method === "DELETE") {
    existing.is_active = false;
    send(200, "Deleted");
    return true;
  }
  let body = "";
  for await (const chunk of request) body += chunk;
  const input = JSON.parse(body);
  const author = authorRows.find((row) => row.id === input.author_id);
  const category = categoryRows.find((row) => row.id === input.category_id);
  if (!author || !category) {
    send(404, "Selected author or category not found");
    return true;
  }
  const saved = {
    ...(existing ?? record(++nextId, input.name)),
    ...input,
    author: { id: author.id, name: author.name },
    category: { id: category.id, name: category.name },
  };
  books.set(saved.id, saved);
  send(request.method === "POST" ? 201 : 200, "Saved", saved);
  return true;
}
