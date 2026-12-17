import { z } from "zod";
const count = z.number().int().nonnegative();
const id = z.number().int().positive();
export const adminDashboardSchema = z.object({
  summary: z.object({
    total_users: count,
    total_members: count,
    total_admins: count,
    total_books: count,
    total_book_copies: count,
    available_book_copies: count,
    total_branches: count,
    total_overdue_borrowers: count,
  }),
  borrowing_statistics: z.object({
    total_borrowed_books: count,
    currently_borrowed_books: count,
    total_returned_books: count,
    total_overdue_books: count,
    total_borrowing_transactions: count,
    borrowed_percentage: z.number().min(0).max(100),
    returned_percentage: z.number().min(0).max(100),
  }),
  overdue_borrowers: z.array(
    z.object({
      borrowing_id: id,
      borrowing_number: z.string(),
      member_id: id,
      member_name: z.string(),
      branch_id: id,
      branch_name: z.string(),
      due_at: z.iso.datetime({ offset: true }),
      overdue_books: count,
      overdue_days: count,
    }),
  ),
  admins: z.array(
    z.object({
      id,
      name: z.string(),
      username: z.string(),
      email: z.string(),
      is_active: z.boolean(),
    }),
  ),
  branches: z.array(
    z.object({
      id,
      name: z.string(),
      location: z.string(),
      contact_no: z.string(),
      is_active: z.boolean(),
    }),
  ),
});
export type AdminDashboardResponse = z.infer<typeof adminDashboardSchema>;
