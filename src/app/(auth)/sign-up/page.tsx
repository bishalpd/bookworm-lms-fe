import type { Metadata } from "next";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { AuthLayout } from "@/features/auth/components/AuthLayout";
import { signUpAction } from "@/features/auth/auth.actions";
export const metadata: Metadata = {
  title: "Sign Up | BookWorm",
  description: "Create a BookWorm Library account.",
};
export default function SignUpPage() {
  return (
    <AuthLayout mode="sign-up">
      <SignUpForm submitAction={signUpAction} />
    </AuthLayout>
  );
}
