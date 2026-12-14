"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AppstoreFilled,
  CompassFilled,
  ReadFilled,
  TeamOutlined,
  BankFilled,
  UserOutlined,
  SettingFilled,
} from "@ant-design/icons";
import { Tooltip } from "antd";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import type { CurrentUser } from "@/features/auth/auth.types";
import { useUser } from "@/features/users/hooks/useUser";
import { BrandLogo } from "@/components/shared/brand-logo";
import { useAppStore } from "@/providers/StoreProvider";
const navigation = [
  { label: "Dashboard", href: "/admin/dashboard", icon: AppstoreFilled },
  { label: "Catalog", href: "/admin/catalog", icon: CompassFilled },
  { label: "Books", href: "/admin/books", icon: ReadFilled },
  { label: "Users", href: "/admin/users", icon: TeamOutlined },
  { label: "Branches", href: "/admin/branches", icon: BankFilled },
];
export function AdminSidebar() {
  const path = usePathname();
  return (
    <aside className="sidebar">
      <BrandLogo />
      <nav aria-label="Administration">
        {navigation.map(({ label, href, icon: Icon }) =>
          href ? (
            <Link
              key={label}
              href={href}
              aria-label={label}
              className={path === href ? "nav-link selected" : "nav-link"}
              aria-current={path === href ? "page" : undefined}
            >
              <Icon />
              <span>{label}</span>
            </Link>
          ) : (
            <Tooltip
              title="Available in a later phase"
              key={label}
              placement="right"
            >
              <button className="nav-link" aria-disabled="true">
                <Icon />
                <span>{label}</span>
              </button>
            </Tooltip>
          ),
        )}
      </nav>
      <SignOutButton className="nav-link logout" />
    </aside>
  );
}
export function AppHeader({ user }: { user: CurrentUser }) {
  const currentUser = useUser();
  const identity = currentUser.data?.data ?? user;
  const setUser = useAppStore((state) => state.setUser);
  useEffect(() => {
    setUser({
      id: identity.id,
      name: identity.name,
      role: { id: identity.role.id, name: identity.role.name },
    });
  }, [identity, setUser]);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <header className="app-header">
      <div className="identity">
        <UserOutlined />
        <div>
          <strong>{identity.name}</strong>
          <small>{identity.role.name === "admin" ? "Admin" : "Member"}</small>
        </div>
      </div>
      <div className="header-right">
        <div className="clock">
          <strong>
            {now?.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            }) ?? "—"}
          </strong>
          <small>
            {now?.toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
            }) ?? "—"}
          </small>
        </div>
        <Tooltip title="Settings are not available in this phase">
          <button
            aria-label="Settings unavailable"
            aria-disabled="true"
            className="settings"
          >
            <SettingFilled />
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
export function AdminShell({
  children,
  user,
  preview = false,
}: {
  children: React.ReactNode;
  user: CurrentUser;
  preview?: boolean;
}) {
  return (
    <div className="admin-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AdminSidebar />
      <div className="main-shell">
        <AppHeader user={user} />
        <main id="main" className="main-content">
          {children}
        </main>
        {preview && (
          <div className="preview-label">MOCK DATA · DEVELOPMENT PREVIEW</div>
        )}
      </div>
    </div>
  );
}
