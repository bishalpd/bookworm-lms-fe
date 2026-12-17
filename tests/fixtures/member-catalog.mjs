import { verifyFixtureToken } from "./tokens.ts";
const borrowedAt = "2026-12-17T06:00:00Z";
const returnedAt = "2026-12-18T09:00:00Z";
const loans = new Map();
const callbacks = new Map();
function summarize(loan) {
  loan.total_books = loan.items.length;
  loan.returned_books = loan.items.filter(
    (item) => item.status === "returned",
  ).length;
  loan.outstanding_books = loan.total_books - loan.returned_books;
  loan.status =
    loan.outstanding_books === 0
      ? "returned"
      : loan.returned_books
        ? "partially_returned"
        : "borrowed";
  loan.completed_at = loan.outstanding_books === 0 ? returnedAt : null;
  return loan;
}
function seed(id, memberId = 2, returned = 0) {
  const member = {
    id: memberId,
    name: "Fictional Reader",
    username: `reader_${memberId}`,
  };
  return summarize({
    id,
    borrowing_number: `BR-CATALOG-${id}`,
    member_id: memberId,
    branch_id: 1,
    member,
    branch: { id: 1, name: "Central Library", location: "Fictional Lane" },
    status: "borrowed",
    borrowed_at: borrowedAt,
    due_at: "2026-12-31T06:00:00Z",
    completed_at: null,
    created_at: borrowedAt,
    updated_at: borrowedAt,
    is_overdue: false,
    items: [1, 2].map((index) => ({
      id: id * 10 + index,
      book_copy_id: id * 100 + index,
      book_copy: {
        id: id * 100 + index,
        accession_number: `COPY-${id}-${index}`,
        book: {
          id: id * 1000 + index,
          name: `Catalog Book ${id}-${index}`,
          language: "English",
          category: { id: 1, name: "Fiction" },
        },
      },
      status: index <= returned ? "returned" : "borrowed",
      returned_at: index <= returned ? returnedAt : null,
      returned_to: index <= returned ? memberId : null,
      receiver:
        index <= returned ? { id: memberId, name: "Fictional Reader" } : null,
    })),
  });
}
for (let id = 101; id <= 115; id++) loans.set(id, seed(id));
loans.set(102, seed(102, 2, 1));
loans.set(201, seed(201, 2, 2));
loans.set(202, seed(202, 3, 2));
export function registerBorrowing(loan, onReturn) {
  loans.set(loan.id, loan);
  if (onReturn) callbacks.set(loan.id, onReturn);
}
export async function handleMemberCatalog(request, send) {
  const url = new URL(request.url, "http://127.0.0.1:8101");
  const match = url.pathname.match(
    /^\/api\/v1\/borrowings\/(me|[0-9]+)(\/return)?$/,
  );
  if (!match) return false;
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (!subject) {
    send(401, "Unauthenticated");
    return true;
  }
  if (subject === "admin-reader") {
    send(403, "Forbidden");
    return true;
  }
  const memberId =
    subject === "member-reader" ? 2 : subject === "reader-a" ? 3 : 4;
  if (match[1] === "me") {
    let rows = [...loans.values()].filter(
      (loan) => loan.member_id === memberId,
    );
    if (url.searchParams.get("outstanding_only") === "true")
      rows = rows.filter((loan) => loan.outstanding_books > 0);
    if (url.searchParams.get("has_returns") === "true")
      rows = rows.filter((loan) => loan.returned_books > 0);
    rows.sort((a, b) => b.id - a.id);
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
  const loan = loans.get(Number(match[1]));
  if (!loan || loan.member_id !== memberId) {
    send(404, "Borrowing not found");
    return true;
  }
  if (!match[2] && request.method === "GET") {
    send(200, "OK", { ...loan, private_test_field: "must-be-stripped" });
    return true;
  }
  if (match[2] && request.method === "POST") {
    let body = "";
    for await (const chunk of request) body += chunk;
    const input = JSON.parse(body);
    const items = input.item_ids.map((id) =>
      loan.items.find((item) => item.id === id),
    );
    if (items.some((item) => !item || item.status === "returned")) {
      send(409, "Some books have already been returned");
      return true;
    }
    for (const item of items) {
      item.status = "returned";
      item.returned_at = returnedAt;
      item.returned_to = memberId;
      item.receiver = { id: memberId, name: "Fictional Reader" };
    }
    callbacks.get(loan.id)?.(items.map((item) => item.book_copy.book.id));
    send(200, "Books returned successfully", summarize(loan));
    return true;
  }
  send(405, "Method not allowed");
  return true;
}

export function dashboardFor(memberId) {
  const rows = [...loans.values()].filter(
    (loan) => loan.member_id === memberId,
  );
  const total = rows.reduce((sum, loan) => sum + loan.total_books, 0);
  const current = rows.reduce((sum, loan) => sum + loan.outstanding_books, 0);
  const returned = rows.reduce((sum, loan) => sum + loan.returned_books, 0);
  return {
    total_borrowed_books: total,
    currently_borrowed_books: current,
    total_returned_books: returned,
    total_overdue_books: rows.reduce(
      (sum, loan) => sum + (loan.is_overdue ? loan.outstanding_books : 0),
      0,
    ),
    total_borrowing_transactions: rows.length,
    max_borrowed_books: 50,
    remaining_borrowing_limit: Math.max(0, 50 - current),
    borrowed_percentage: total
      ? Math.round((current / total) * 10000) / 100
      : 0,
    returned_percentage: total
      ? Math.round((returned / total) * 10000) / 100
      : 0,
  };
}

export function catalogRecords() {
  return [...loans.values()];
}
