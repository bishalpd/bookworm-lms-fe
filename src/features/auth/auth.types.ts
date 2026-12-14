import type { z } from "zod";
import type {
  changePasswordSchema,
  loginSchema,
  registrationSchema,
  signUpSchema,
  currentUserSchema,
} from "./auth.schema";
import type { HttpErrorDetails } from "@/lib/http/http-error";
export type CurrentUser = z.infer<typeof currentUserSchema>;
export type AuthDestination =
  | "/admin/dashboard"
  | "/member/dashboard"
  | "/sign-in"
  | "/sign-in?registered=1";
export interface AuthNavigation {
  redirectTo: AuthDestination;
}

export type LoginInput = z.infer<typeof loginSchema>;
export type RegistrationInput = z.infer<typeof registrationSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; error: HttpErrorDetails };
export type AuthSubmitAction<T> = (
  input: T,
) => Promise<ActionResult<AuthNavigation>>;
export interface SignInFormProps {
  submitAction?: AuthSubmitAction<LoginInput>;
  registrationComplete?: boolean;
}
export interface SignUpFormProps {
  submitAction?: AuthSubmitAction<RegistrationInput>;
}
export type AuthFeedback = "unavailable" | "success" | null;
