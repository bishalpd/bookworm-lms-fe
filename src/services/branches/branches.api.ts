import { z } from "zod";
import { pageSchema } from "@/services/management/contracts";
import { browserHttp } from "@/lib/http/browser-client";
import { branchResponseSchema, savedBy } from "@/services/management/contracts";
import type { BranchInput } from "@/features/branches/branches.types";
const map = (branch: z.infer<typeof branchResponseSchema>) => ({
  id: branch.id,
  name: branch.name,
  contactNo: branch.contact_no,
  location: branch.location,
  savedBy: savedBy(branch.creator),
});
export const branchesApi = {
  list: async (search = "", signal?: AbortSignal, page = 1, pageSize = 10) => {
    const result = await browserHttp.get("/admin/branches", {
      params: { search, page, page_size: pageSize },
      signal,
      schema: pageSchema(branchResponseSchema),
    });
    return { ...result, items: result.items.map(map) };
  },
  detail: async (id: number, signal?: AbortSignal) =>
    map(
      await browserHttp.get(`/admin/branches/${id}`, {
        signal,
        schema: branchResponseSchema,
      }),
    ),
  save: async (input: BranchInput, id?: number) => {
    const body = {
      name: input.name,
      contact_no: input.contactNo,
      location: input.location,
    };
    return map(
      id === undefined
        ? await browserHttp.post("/admin/branches", body, {
            schema: branchResponseSchema,
          })
        : await browserHttp.patch(`/admin/branches/${id}`, body, {
            schema: branchResponseSchema,
          }),
    );
  },
  remove: (id: number) => browserHttp.delete(`/admin/branches/${id}`),
};
