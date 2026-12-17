import { z } from "zod";
const count = z.number().int().nonnegative();
export const memberDashboardSchema = z.object({
  total_borrowed_books: count,
  currently_borrowed_books: count,
  total_returned_books: count,
  total_overdue_books: count,
  total_borrowing_transactions: count,
  max_borrowed_books: count,
  remaining_borrowing_limit: count,
  borrowed_percentage: z.number().min(0).max(100),
  returned_percentage: z.number().min(0).max(100),
});
export type MemberDashboardResponse = z.infer<typeof memberDashboardSchema>;
