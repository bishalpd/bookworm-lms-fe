import type { Metadata } from "next";
import { SignInForm } from "@/features/auth/components/SignInForm";
import { AuthLayout } from "@/features/auth/components/AuthLayout";
import { signInAction } from "@/features/auth/auth.actions";
export const metadata: Metadata = {
  title: "Sign In | BookWorm",
  description: "Sign in to BookWorm Library.",
};
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  const registered = (await searchParams).registered === "1";
  return (
    <AuthLayout mode="sign-in">
      <SignInForm
        submitAction={signInAction}
        registrationComplete={registered}
      />
    </AuthLayout>
  );
}
