import { z } from "zod";
import {
  userResponseSchema,
  apiResponseSchema,
} from "@/features/auth/auth.schema";
export { apiResponseSchema };
export const creatorSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  role: z.object({ id: z.number().int(), name: z.string() }),
});
export const userDetailSchema = userResponseSchema.extend({
  creator: creatorSchema.nullish(),
  updated_at: z.string(),
});
export const branchResponseSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  contact_no: z.string(),
  location: z.string(),
  is_active: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  created_by: z.number().nullable().optional(),
  creator: creatorSchema.nullish(),
});
export const branchInputSchema = z.object({
  name: z
    .string({ error: "Enter name" })
    .trim()
    .min(1, "Enter name")
    .min(2, "Use 2-150 characters")
    .max(150),
  contactNo: z
    .string()
    .trim()
    .min(5)
    .max(30)
    .regex(/^\+?[0-9\s()\-]+$/),
  location: z.string().trim().min(2).max(255),
});
export const branchBodySchema = z
  .object({
    name: branchInputSchema.shape.name,
    contact_no: branchInputSchema.shape.contactNo,
    location: branchInputSchema.shape.location,
  })
  .strict();
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int(),
    page: z.number().int(),
    page_size: z.number().int(),
    total_pages: z.number().int(),
  });
export const savedBy = (
  creator: z.infer<typeof creatorSchema> | null | undefined,
) => (creator ? { name: creator.name, role: creator.role.name } : undefined);
