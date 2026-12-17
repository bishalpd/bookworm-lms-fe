import { browserHttp } from "@/lib/http/browser-client";
import { pageSchema } from "@/services/management/contracts";
import { borrowingSchema } from "@/features/member/inventory/inventory.contracts";
import type { CatalogTab } from "@/stores/app-store";
export const catalogApi = {
  list: (
    tab: CatalogTab,
    search: string,
    page: number,
    pageSize: number,
    signal?: AbortSignal,
  ) =>
    browserHttp.get("/admin/catalog", {
      params: { tab, search, page, page_size: pageSize },
      signal,
      schema: pageSchema(borrowingSchema),
    }),
  detail: (id: number, signal?: AbortSignal) =>
    browserHttp.get(`/admin/catalog/${id}`, {
      signal,
      schema: borrowingSchema,
    }),
};
