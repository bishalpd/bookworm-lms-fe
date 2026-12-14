export interface UserInput {
  name: string;
  email: string;
  username: string;
  password?: string;
}
export interface UserView {
  id: number;
  name: string;
  username: string;
  email: string;
  savedBy?: { name: string; role: string };
}
import type { ListFilters } from "@/lib/query/query-keys";
export type UserListFilters = Omit<ListFilters, "sortBy" | "filters"> & {
  readonly sortBy?: "id" | "name" | "email" | "username";
  readonly filters?: Readonly<
    Partial<Pick<UserView, "id" | "name" | "email" | "username">>
  >;
};
