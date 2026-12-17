import { z } from "zod";
export const acquireInputSchema = z
  .object({
    branch_id: z.number().int().positive(),
    book_ids: z
      .array(z.number().int().positive())
      .min(1)
      .max(100)
      .refine(
        (ids) => new Set(ids).size === ids.length,
        "Duplicate book IDs are not allowed",
      ),
  })
  .strict();
const person = z.object({ id: z.number().int(), name: z.string() });
const borrowingItem = z.object({
  id: z.number().int(),
  book_copy_id: z.number().int(),
  book_copy: z.object({
    id: z.number().int(),
    accession_number: z.string(),
    book: z.object({
      id: z.number().int(),
      name: z.string(),
      language: z.string(),
      category: z.object({ id: z.number().int(), name: z.string() }).optional(),
    }),
  }),
  status: z.enum(["borrowed", "returned"]),
  returned_at: z.string().nullable(),
  returned_to: z.number().nullable(),
  receiver: person.nullable(),
});
export const borrowingSchema = z.object({
  id: z.number().int(),
  borrowing_number: z.string(),
  member_id: z.number().int(),
  branch_id: z.number().int(),
  member: person.extend({ username: z.string() }),
  branch: person.extend({ location: z.string() }),
  status: z.enum(["borrowed", "partially_returned", "returned"]),
  borrowed_at: z.iso.datetime({ offset: true }),
  due_at: z.iso.datetime({ offset: true }),
  completed_at: z.string().nullable(),
  items: z.array(borrowingItem),
  created_at: z.string(),
  updated_at: z.string(),
  total_books: z.number().int(),
  returned_books: z.number().int(),
  outstanding_books: z.number().int(),
  is_overdue: z.boolean(),
});
export type Borrowing = z.infer<typeof borrowingSchema>;
export type AcquireInput = z.infer<typeof acquireInputSchema>;
