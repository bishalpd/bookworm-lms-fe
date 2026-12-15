import { z } from "zod";
import { pageSchema } from "@/services/management/contracts";
import { browserHttp } from "@/lib/http/browser-client";
import { userDetailSchema, savedBy } from "@/services/management/contracts";
import { userResponseSchema } from "@/features/auth/auth.schema";
import type { UserInput } from "@/features/users/users.types";
const map = (
  user: z.infer<typeof userResponseSchema> & {
    creator?: z.infer<typeof userDetailSchema>["creator"];
  },
) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  username: user.username,
  savedBy: savedBy(user.creator),
});
export const usersApi = {
  list: async (search = "", signal?: AbortSignal, page = 1, pageSize = 10) => {
    const result = await browserHttp.get("/admin/users", {
      params: { search, page, page_size: pageSize },
      signal,
      schema: pageSchema(userResponseSchema),
    });
    return { ...result, items: result.items.map(map) };
  },
  detail: async (id: number, signal?: AbortSignal) =>
    map(
      await browserHttp.get(`/admin/users/${id}`, {
        signal,
        schema: userDetailSchema,
      }),
    ),
  create: async (input: UserInput) =>
    map(
      await browserHttp.post("/admin/users", input, {
        schema: userDetailSchema,
      }),
    ),
  update: async (id: number, input: UserInput) => {
    const { password, ...rest } = input;
    return map(
      await browserHttp.patch(
        `/admin/users/${id}`,
        { ...rest, ...(password ? { password } : {}) },
        { schema: userDetailSchema },
      ),
    );
  },
  remove: (id: number) => browserHttp.delete(`/admin/users/${id}`),
};
