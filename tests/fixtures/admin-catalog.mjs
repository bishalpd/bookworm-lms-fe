import { verifyFixtureToken } from "./tokens.ts";
import { catalogRecords, registerBorrowing } from "./member-catalog.mjs";
const template = catalogRecords()[0];
for (const [id, returned] of [
  [301, 0],
  [302, 1],
  [303, 2],
]) {
  const loan = structuredClone(template);
  Object.assign(loan, {
    id,
    borrowing_number: `BR-ADMIN-${id}`,
    member_id: 8,
    member: {
      id: 8,
      name: "Fictional Branch Reader",
      username: "branch_reader",
    },
    borrowed_at: "2019-12-01T00:00:00Z",
    due_at: "2020-01-01T00:00:00Z",
    status:
      returned === 2
        ? "returned"
        : returned
          ? "partially_returned"
          : "borrowed",
    completed_at: returned === 2 ? "2025-01-01T00:00:00Z" : null,
    total_books: 2,
    returned_books: returned,
    outstanding_books: 2 - returned,
    is_overdue: returned < 2,
  });
  loan.items = loan.items.map((item, index) => ({
    ...item,
    id: id * 10 + index + 1,
    book_copy_id: id * 100 + index + 1,
    book_copy: {
      ...item.book_copy,
      id: id * 100 + index + 1,
      accession_number: `ADMIN-COPY-${id}-${index + 1}`,
      book: {
        ...item.book_copy.book,
        id: id * 1000 + index + 1,
        name: `Admin Catalog Book ${id}-${index + 1}`,
      },
    },
    status: index < returned ? "returned" : "borrowed",
    returned_at: index < returned ? "2025-01-01T00:00:00Z" : null,
    returned_to: index < returned ? 8 : null,
    receiver:
      index < returned ? { id: 8, name: "Fictional Branch Reader" } : null,
  }));
  registerBorrowing(loan);
}
export function handleAdminCatalog(request, send) {
  const url = new URL(request.url, "http://127.0.0.1:8101");
  const match = url.pathname.match(
    /^\/api\/v1\/borrowings(?:\/(overdue|[0-9]+))?$/,
  );
  if (!match || request.method !== "GET") return false;
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (subject !== "admin-reader") return false;
  let rows = catalogRecords();
  if (match[1] && match[1] !== "overdue") {
    const loan = rows.find((row) => row.id === Number(match[1]));
    send(
      loan ? 200 : 404,
      loan ? "OK" : "Borrowing not found",
      loan ? { ...loan, private_test_field: "must-be-stripped" } : null,
    );
    return true;
  }
  if (match[1] === "overdue" || url.searchParams.get("overdue_only") === "true")
    rows = rows.filter((row) => row.is_overdue && row.outstanding_books > 0);
  const search = (url.searchParams.get("search") ?? "").toLowerCase();
  if (search)
    rows = rows.filter(
      (row) =>
        row.borrowing_number.toLowerCase().includes(search) ||
        (/^[0-9]+$/.test(search) && row.id === Number(search)),
    );
  rows.sort(
    (a, b) =>
      Date.parse(b.borrowed_at) - Date.parse(a.borrowed_at) || b.id - a.id,
  );
  const page = Number(url.searchParams.get("page") ?? 1),
    size = Number(url.searchParams.get("page_size") ?? 10);
  send(200, "OK", {
    items: rows.slice((page - 1) * size, page * size),
    total: rows.length,
    page,
    page_size: size,
    total_pages: Math.ceil(rows.length / size),
  });
  return true;
}
