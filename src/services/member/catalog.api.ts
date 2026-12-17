import { browserHttp } from "@/lib/http/browser-client";
import { pageSchema } from "@/services/management/contracts";
import { borrowingSchema } from "@/features/member/inventory/inventory.contracts";
import type {
  CatalogTab,
  ReturnInput,
} from "@/features/member/catalog/catalog.contracts";
export const memberCatalogApi = {
  list: (
    tab: CatalogTab,
    search: string,
    page: number,
    pageSize: number,
    signal?: AbortSignal,
  ) =>
    browserHttp.get("/member/borrowings", {
      params: { tab, search, page, page_size: pageSize },
      signal,
      schema: pageSchema(borrowingSchema),
    }),
  detail: (id: number, signal?: AbortSignal) =>
    browserHttp.get(`/member/borrowings/${id}`, {
      signal,
      schema: borrowingSchema,
    }),
  returnBooks: (id: number, input: ReturnInput) =>
    browserHttp.post(`/member/borrowings/${id}/return`, input, {
      schema: borrowingSchema,
    }),
};
