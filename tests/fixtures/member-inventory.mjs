import { registerBorrowing } from "./member-catalog.mjs";
import { verifyFixtureToken } from "./tokens.ts";
const timestamp = "2026-12-17T00:00:00Z";
const branches = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  name:
    i === 0
      ? "Central Library"
      : i === 1
        ? "Riverside Library"
        : `Library ${String(i + 1).padStart(2, "0")}`,
  contact_no: "00123456789",
  location: "Fictional Lane",
  is_active: true,
  created_at: timestamp,
  updated_at: timestamp,
}));
const categories = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  name:
    i === 0
      ? "Fiction"
      : i === 1
        ? "Poetry"
        : `Category ${String(i + 1).padStart(2, "0")}`,
  is_active: true,
  created_at: timestamp,
  updated_at: timestamp,
}));
const stock = new Map([
  [
    1,
    new Map(Array.from({ length: 13 }, (_, i) => [1001 + i, i === 3 ? 0 : 5])),
  ],
  [
    2,
    new Map([
      [1001, 2],
      [1002, 0],
    ]),
  ],
]);
let borrowingId = 1;
function book(id, available) {
  const index = id - 1001;
  const category = categories[index % 2];
  return {
    id,
    name: `Branch Book ${String(index + 1).padStart(2, "0")}`,
    author_id: 1,
    category_id: category.id,
    author: { id: 1, name: "Robin Blake" },
    category: { id: category.id, name: category.name },
    language: "English",
    description: "Fictional inventory",
    isbn: null,
    publication_year: null,
    publisher: null,
    is_active: true,
    created_at: timestamp,
    updated_at: timestamp,
    total_quantity: 5,
    available_quantity: available,
    borrowed_quantity: 5 - available,
    damaged_quantity: 0,
    lost_quantity: 0,
    withdrawn_quantity: 0,
    is_available: available > 0,
  };
}
export async function handleMemberInventory(request, send) {
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (!subject || subject === "admin-reader") return false;
  const url = new URL(request.url, "http://127.0.0.1:8101");
  if (!/^\/api\/v1\/(books|branches|categories|borrowings)$/.test(url.pathname))
    return false;
  if (url.pathname === "/api/v1/borrowings" && request.method === "POST") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const input = JSON.parse(body);
    const branch = branches.find((row) => row.id === input.branch_id);
    const counts = stock.get(input.branch_id);
    if (!branch) {
      send(404, "Branch not found");
      return true;
    }
    if (input.book_ids.some((id) => !counts?.has(id) || counts.get(id) < 1)) {
      send(409, "A selected book is no longer available at this library");
      return true;
    }
    const member = {
      id: subject === "member-reader" ? 2 : subject === "reader-a" ? 3 : 4,
      name: "Fictional Reader",
      username: "member_reader",
    };
    for (const id of input.book_ids) counts.set(id, counts.get(id) - 1);
    const items = input.book_ids.map((id, index) => ({
      id: index + 1,
      book_copy_id: id + 10000,
      book_copy: {
        id: id + 10000,
        accession_number: `TEST-${id}`,
        book: { id, name: book(id, 0).name, language: "English" },
      },
      status: "borrowed",
      returned_at: null,
      returned_to: null,
      receiver: null,
    }));
    const id = borrowingId++;
    const response = {
      id,
      borrowing_number: `BR-TEST-${id}`,
      member_id: member.id,
      member,
      branch_id: branch.id,
      branch: { id: branch.id, name: branch.name, location: branch.location },
      status: "borrowed",
      borrowed_at: timestamp,
      due_at: "2027-01-10T12:00:00Z",
      completed_at: null,
      items,
      created_at: timestamp,
      updated_at: timestamp,
      total_books: items.length,
      returned_books: 0,
      outstanding_books: items.length,
      is_overdue: false,
    };
    registerBorrowing(response, (ids) => {
      for (const id of ids) counts.set(id, counts.get(id) + 1);
    });
    send(201, "Books borrowed successfully", response);
    return true;
  }
  if (request.method !== "GET") return false;
  let rows;
  if (url.pathname === "/api/v1/branches") rows = branches;
  else if (url.pathname === "/api/v1/categories") rows = categories;
  else if (url.pathname === "/api/v1/books") {
    const branchId = Number(url.searchParams.get("branch_id"));
    if (!branches.some((row) => row.id === branchId)) {
      send(404, "Branch not found");
      return true;
    }
    rows = [...(stock.get(branchId) ?? new Map())].map(([id, count]) =>
      book(id, count),
    );
    if (url.searchParams.has("category_id"))
      rows = rows.filter(
        (row) =>
          row.category_id === Number(url.searchParams.get("category_id")),
      );
  } else return false;
  const search = (url.searchParams.get("search") ?? "").toLowerCase();
  rows = rows.filter((row) =>
    [row.id, row.name, row.author?.name, row.category?.name].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search),
    ),
  );
  const page = Number(url.searchParams.get("page") ?? 1);
  const pageSize = Number(url.searchParams.get("page_size") ?? 10);
  send(200, "OK", {
    items: rows.slice((page - 1) * pageSize, page * pageSize),
    total: rows.length,
    page,
    page_size: pageSize,
    total_pages: Math.ceil(rows.length / pageSize),
  });
  return true;
}
