import { z } from "zod";
import { creatorSchema } from "@/services/management/contracts";
export const bookInputSchema = z.object({
  name: z.string({ error: "Enter name" }).trim().min(1, "Enter name").max(255),
  authorId: z.number({ error: "Select an author" }).int().positive(),
  categoryId: z.number({ error: "Select a type" }).int().positive(),
  language: z
    .string({ error: "Enter language" })
    .trim()
    .min(2, "Use 2-50 characters")
    .max(50),
  description: z.string().max(10000).optional(),
});
export type BookCatalogInput = z.infer<typeof bookInputSchema>;
export const bookBodySchema = z
  .object({
    name: bookInputSchema.shape.name,
    author_id: bookInputSchema.shape.authorId,
    category_id: bookInputSchema.shape.categoryId,
    language: bookInputSchema.shape.language,
    description: z.string().trim().max(10000).nullable().optional(),
  })
  .strict();
const reference = z.object({ id: z.number().int(), name: z.string() });
export const lookupSchema = reference.extend({
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  description: z.string().nullable().optional(),
});
export const bookResponseSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  author_id: z.number().int(),
  category_id: z.number().int(),
  author: reference,
  category: reference,
  language: z.string(),
  description: z.string().nullable().optional(),
  isbn: z.string().nullable().optional(),
  publication_year: z.number().int().nullable().optional(),
  publisher: z.string().nullable().optional(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});
export const bookDetailSchema = bookResponseSchema.extend({
  created_by: z.number().nullable().optional(),
  creator: creatorSchema.nullish(),
});
export const bookListSchema = bookResponseSchema.extend({
  total_quantity: z.number().int().nonnegative(),
  available_quantity: z.number().int().nonnegative(),
  borrowed_quantity: z.number().int().nonnegative(),
  damaged_quantity: z.number().int().nonnegative(),
  lost_quantity: z.number().int().nonnegative(),
  withdrawn_quantity: z.number().int().nonnegative(),
  is_available: z.boolean(),
});
export interface CatalogBook extends BookCatalogInput {
  id: number;
  author: string;
  type: string;
  availability: "Available" | "Borrowed" | "Unavailable";
  savedBy?: { name: string; role: string };
}
