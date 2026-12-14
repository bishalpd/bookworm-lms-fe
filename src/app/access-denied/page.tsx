import { SignOutButton } from "@/features/auth/components/SignOutButton";
export default function AccessDenied() {
  return (
    <main className="mode-required">
      <h1>Access restricted</h1>
      <p>Your account does not have an authorized application role.</p>
      <SignOutButton />
    </main>
  );
}
