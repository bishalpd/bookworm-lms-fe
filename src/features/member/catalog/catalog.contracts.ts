import { z } from "zod";
export const returnInputSchema = z
  .object({
    item_ids: z
      .array(z.number().int().positive())
      .min(1, "Select at least one book to return")
      .max(100)
      .refine(
        (ids) => new Set(ids).size === ids.length,
        "Duplicate item IDs are not allowed",
      ),
  })
  .strict();
export type ReturnInput = z.infer<typeof returnInputSchema>;
export type CatalogTab = "borrowed" | "returned";
