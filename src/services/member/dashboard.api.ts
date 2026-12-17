import { browserHttp } from "@/lib/http/browser-client";
import { memberDashboardSchema } from "@/features/member/dashboard/dashboard.contracts";
export const memberDashboardApi = {
  get: (signal?: AbortSignal) =>
    browserHttp.get("/member/dashboard", {
      signal,
      schema: memberDashboardSchema,
    }),
};
