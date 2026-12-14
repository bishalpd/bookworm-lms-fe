import { z } from "zod";
export const loginSchema = z.object({
  username: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});
export const registrationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .min(2, "Use 2–100 characters")
    .max(100, "Use 2–100 characters"),
  username: z
    .string()
    .min(1, "Enter a username")
    .min(3, "Use 3–50 letters, numbers or underscores")
    .max(50, "Use 3–50 letters, numbers or underscores")
    .regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers or underscores only"),
  email: z
    .string()
    .min(1, "Enter your email")
    .pipe(z.email("Enter a valid email address")),
  password: z
    .string()
    .min(1, "Enter a password")
    .min(8, "Use 8–128 characters")
    .max(128, "Use 8–128 characters"),
});
export const signUpSchema = registrationSchema
  .extend({ confirmPassword: z.string().min(1, "Confirm your password") })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
// Zod strips frontend-only confirmation and any unexpected role field from the backend payload.
export function toRegistrationInput(values: z.infer<typeof signUpSchema>) {
  return registrationSchema.parse(signUpSchema.parse(values));
}
export function authFieldRule(schema: z.ZodType) {
  return {
    validator: async (_: unknown, value: unknown) => {
      const result = schema.safeParse(value ?? "");
      if (!result.success) throw new Error(result.error.issues[0].message);
    },
  };
}
export const changePasswordSchema = z.object({
  current_password: z.string().min(1).max(128),
  new_password: z.string().min(8).max(128),
});
export const userResponseSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  username: z.string(),
  email: z.email(),
  role: z.object({ id: z.number().int(), name: z.string() }),
  is_active: z.boolean(),
  is_verified: z.boolean(),
  created_at: z.iso.datetime({ offset: true }),
});
export const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.literal("bearer").default("bearer"),
});
export const currentUserSchema = userResponseSchema.pick({
  id: true,
  name: true,
  role: true,
});
export function apiResponseSchema<T extends z.ZodType>(data: T) {
  return z.object({
    success: z.boolean().default(true),
    status_code: z.number().int().default(200),
    message: z.string(),
    data: data.nullable().default(null),
  });
}
