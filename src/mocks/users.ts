import type {
  UserInput,
  UserView,
  UserListFilters,
} from "@/features/users/users.types";
import { HttpError } from "@/lib/http/http-error";
import {
  createUserSchema,
  updateUserSchema,
} from "@/features/users/users.schemas";
const names = [
  "Jamie Parker",
  "Taylor Reed",
  "Jordan Ellis",
  "Casey Brooks",
  "Riley Hayes",
  "Morgan Wells",
  "Quinn Carter",
  "Avery Lane",
  "Drew Bennett",
  "Robin Blake",
  "Cameron Gray",
  "Skyler Quinn",
];
let records: UserView[] = names.map((name, index) => ({
  id: index + 1,
  name,
  username: name.toLowerCase().replace(" ", "_"),
  email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
  savedBy: { name: "Alex Morgan", role: "Admin" },
}));
let nextId = 13;
export type MockFault = "load" | "mutation" | null;
let fault: MockFault = null;
export function setMockFault(value: MockFault) {
  fault = value;
}
const pause = () => new Promise((resolve) => setTimeout(resolve, 180));
export const mockUsers = {
  async list(
    filters: UserListFilters = {},
    signal?: AbortSignal,
  ): Promise<UserView[]> {
    signal?.throwIfAborted();
    if (
      (filters.page !== undefined &&
        (!Number.isInteger(filters.page) || filters.page < 1)) ||
      (filters.pageSize !== undefined &&
        (!Number.isInteger(filters.pageSize) || filters.pageSize < 1))
    )
      throw new HttpError({
        status: 422,
        code: "VALIDATION_ERROR",
        message: "Page and page size must be positive integers.",
        fields: [],
      });
    await pause();
    signal?.throwIfAborted();
    if (fault === "load")
      throw new Error("Unable to load users. Please try again.");
    const search = filters.search?.trim().toLowerCase();
    let rows = records.filter(
      (row) =>
        !search ||
        String(row.id).includes(search) ||
        row.name.toLowerCase().includes(search),
    );
    if (filters.filters)
      rows = rows.filter((row) =>
        Object.entries(filters.filters!).every(
          ([key, value]) =>
            value === undefined ||
            String(row[key as keyof UserView]).toLowerCase() ===
              String(value).toLowerCase(),
        ),
      );
    if (
      filters.sortBy &&
      ["id", "name", "email", "username"].includes(filters.sortBy)
    ) {
      const field = filters.sortBy as "id" | "name" | "email" | "username";
      rows = [...rows].sort((a, b) => {
        const result =
          field === "id"
            ? a.id - b.id
            : String(a[field]).localeCompare(String(b[field]));
        return filters.sortOrder === "desc" ? -result : result;
      });
    }
    if (filters.pageSize !== undefined) {
      const start = Math.max(0, (filters.page ?? 1) - 1) * filters.pageSize;
      rows = rows.slice(start, start + filters.pageSize);
    }
    return rows.map((row) => ({ ...row }));
  },
  async save(input: UserInput, id?: number): Promise<UserView> {
    if (id !== undefined && (!Number.isInteger(id) || id < 1))
      throw new HttpError({
        status: 422,
        code: "VALIDATION_ERROR",
        message: "A valid user ID is required.",
        fields: [],
      });
    if (id !== undefined && !records.some((row) => row.id === id))
      throw new HttpError({
        status: 404,
        code: "HTTP_404",
        message: "User not found.",
        fields: [],
      });
    input = (id === undefined ? createUserSchema : updateUserSchema).parse(
      input,
    );
    await pause();
    if (fault === "mutation")
      throw new Error("Unable to save user. Your changes have been preserved.");
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim().toLowerCase();
    if (
      records.some(
        (row) =>
          row.id !== id && (row.email === email || row.username === username),
      )
    )
      throw new Error("Email or username already exists");
    const row: UserView = {
      id: id ?? nextId++,
      name: input.name.trim(),
      email,
      username,
      savedBy: { name: "Alex Morgan", role: "Admin" },
    };
    records = id
      ? records.map((old) => (old.id === id ? row : old))
      : [...records, row];
    return row;
  },
  async remove(id: number) {
    if (!Number.isInteger(id) || id < 1)
      throw new HttpError({
        status: 422,
        code: "VALIDATION_ERROR",
        message: "A valid user ID is required.",
        fields: [],
      });
    await pause();
    if (fault === "mutation")
      throw new Error("Unable to delete user. Please try again.");
    records = records.filter((row) => row.id !== id);
  },
};
