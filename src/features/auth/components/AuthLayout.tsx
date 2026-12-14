import { BrandLogo } from "@/components/shared/brand-logo";
import Link from "next/link";
import "./auth.css";
/** Split-panel layout from the supplied auth reference; panels stack on narrow screens. */
export function AuthLayout({
  children,
  mode,
}: {
  children: React.ReactNode;
  mode: "sign-in" | "sign-up";
}) {
  const signingIn = mode === "sign-in";
  return (
    <main className="auth-page">
      <div className={`auth-panel auth-panel-${mode}`}>
        <div className="auth-form-panel">{children}</div>
        <aside className="auth-brand-panel" aria-label="BookWorm Library">
          <BrandLogo />
          <div className="auth-brand-navigation">
            <p>
              {signingIn
                ? "New to our platform? Sign Up now."
                : "Already have an account? Sign In now."}
            </p>
            <Link
              href={signingIn ? "/sign-up" : "/sign-in"}
              aria-label={signingIn ? "Sign Up" : "Sign In"}
            >
              {signingIn ? "SIGN UP" : "SIGN IN"}
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
