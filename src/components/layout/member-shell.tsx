"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppstoreFilled, CompassFilled, ReadFilled } from "@ant-design/icons";
import { Tooltip } from "antd";
import { BrandLogo } from "@/components/shared/brand-logo";
import { AppHeader } from "./admin-shell";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import type { CurrentUser } from "@/features/auth/auth.types";
import "@/features/member/member.css";
export function MemberSidebar() {
  const path = usePathname();
  return (
    <aside className="sidebar member-sidebar">
      <BrandLogo markOnly />
      <nav aria-label="Member navigation">
        {[
          {
            label: "Dashboard",
            href: "/member/dashboard",
            icon: AppstoreFilled,
          },
          { label: "Catalog", href: "/member/catalog", icon: CompassFilled },
          { label: "Books", href: "/member/books", icon: ReadFilled },
        ].map(({ label, href, icon: Icon }) => (
          <Tooltip key={href} title={label} placement="right">
            <Link
              className={path === href ? "nav-link selected" : "nav-link"}
              href={href}
              aria-label={label}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon />
            </Link>
          </Tooltip>
        ))}
      </nav>
      <SignOutButton className="nav-link logout member-logout" />
    </aside>
  );
}
export function MemberShell({
  user,
  preview,
  children,
}: {
  user: CurrentUser;
  preview: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="member-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <MemberSidebar />
      <div className="main-shell">
        <AppHeader user={user} />
        <main className="member-content" id="main">
          {children}
        </main>
        {preview && (
          <div className="preview-label">MOCK DATA · DEVELOPMENT PREVIEW</div>
        )}
      </div>
    </div>
  );
}
export function MemberBrandedArea({ children }: { children: React.ReactNode }) {
  return (
    <div className="member-branded-area">
      <div className="member-table-area">{children}</div>
      <aside className="member-brand-strip" aria-hidden="true">
        <span>BOOK</span>
        <span>WORM</span>
      </aside>
    </div>
  );
}
