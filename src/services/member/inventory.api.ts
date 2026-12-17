import { z } from "zod";
import { browserHttp } from "@/lib/http/browser-client";
import { pageSchema } from "@/services/management/contracts";
import { bookListSchema } from "@/features/books/books.contracts";
import {
  borrowingSchema,
  type AcquireInput,
} from "@/features/member/inventory/inventory.contracts";
const optionSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  is_active: z.boolean(),
});
export type InventoryBook = z.infer<typeof bookListSchema>;
export interface InventoryFilters {
  branchId?: number;
  categoryId?: number;
  search: string;
  page: number;
  pageSize: number;
}
export const memberInventoryApi = {
  list: (filters: InventoryFilters, signal?: AbortSignal) =>
    browserHttp.get("/member/books", {
      params: {
        branch_id: filters.branchId,
        category_id: filters.categoryId,
        search: filters.search,
        page: filters.page,
        page_size: filters.pageSize,
      },
      signal,
      schema: pageSchema(bookListSchema),
    }),
  options: (
    resource: "branches" | "categories",
    search: string,
    page: number,
    signal?: AbortSignal,
  ) =>
    browserHttp.get(`/member/${resource}`, {
      params: { search, page, page_size: 20 },
      signal,
      schema: pageSchema(optionSchema),
    }),
  acquire: (input: AcquireInput) =>
    browserHttp.post("/member/borrowings", input, { schema: borrowingSchema }),
};
