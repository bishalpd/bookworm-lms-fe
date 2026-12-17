import { browserHttp } from "@/lib/http/browser-client";
import { adminDashboardSchema } from "@/features/dashboard/dashboard.contracts";
export const adminDashboardApi = {
  get: (signal?: AbortSignal) =>
    browserHttp.get("/admin/dashboard", {
      signal,
      schema: adminDashboardSchema,
    }),
};
