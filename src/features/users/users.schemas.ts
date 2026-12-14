import { z } from "zod";
import type { UserInput } from "./users.types";
const name = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .min(2, "Use 2–100 characters")
  .max(100, "Use 2–100 characters");
const email = z
  .string()
  .min(1, "Enter an email")
  .pipe(z.email("Enter a valid email"));
const username = z
  .string()
  .min(1, "Enter a username")
  .min(3, "Use 3–50 letters, numbers or underscores")
  .max(50, "Use 3–50 letters, numbers or underscores")
  .regex(/^[a-zA-Z0-9_]+$/, "Use 3–50 letters, numbers or underscores");
const password = z
  .string()
  .min(1, "Enter a password")
  .min(8, "Use 8–128 characters")
  .max(128, "Use 8–128 characters");
// UI/mock schemas only. No backend admin update endpoint is implied.
export const createUserSchema = z.object({ name, email, username, password });
export const updateUserSchema = z.object({
  name,
  email,
  username,
  password: password
    .optional()
    .or(z.literal(""))
    .transform((value) => value || undefined),
});
export function userFieldRule(field: keyof UserInput, updating: boolean) {
  return {
    validator: async (_: unknown, value: unknown) => {
      const schema = (updating ? updateUserSchema : createUserSchema).shape[
        field
      ];
      const result = schema.safeParse(value ?? "");
      if (!result.success) throw new Error(result.error.issues[0].message);
    },
  };
}
