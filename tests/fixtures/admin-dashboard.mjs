import { verifyFixtureToken } from "./tokens.ts";
export function handleAdminDashboard(request, send) {
  const url = new URL(request.url, "http://fixture");
  if (url.pathname !== "/api/v1/dashboard/admin") return false;
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (subject !== "admin-reader") {
    send(subject ? 403 : 401, "Forbidden");
    return true;
  }
  send(200, "Dashboard", {
    summary: {
      total_users: 72,
      total_members: 70,
      total_admins: 2,
      total_books: 45,
      total_book_copies: 120,
      available_book_copies: 90,
      total_branches: 3,
      total_overdue_borrowers: 1,
    },
    borrowing_statistics: {
      total_borrowed_books: 100,
      currently_borrowed_books: 30,
      total_returned_books: 70,
      total_overdue_books: 2,
      total_borrowing_transactions: 44,
      borrowed_percentage: 30,
      returned_percentage: 70,
    },
    admins: [
      {
        id: 1,
        name: "Dashboard Admin",
        username: "dashboard_admin",
        email: "admin@example.com",
        is_active: true,
      },
      {
        id: 9,
        name: "Inactive Admin",
        username: "inactive_admin",
        email: "inactive@example.com",
        is_active: false,
      },
    ].slice(0, Number(url.searchParams.get("admin_limit") ?? 5)),
    branches: [
      {
        id: 3,
        name: "Dashboard Central",
        location: "Central",
        contact_no: "0123",
        is_active: true,
      },
    ],
    overdue_borrowers: [
      {
        borrowing_id: 301,
        borrowing_number: "BR-ADMIN-301",
        member_id: 8,
        member_name: "Dashboard Reader",
        branch_id: 3,
        branch_name: "Dashboard Central",
        due_at: "2020-01-01T00:00:00Z",
        overdue_books: 2,
        overdue_days: 5,
      },
    ],
    private_test_field: "strip",
  });
  return true;
}
