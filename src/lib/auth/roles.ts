import type { AuthDestination } from "@/features/auth/auth.types";
export function dashboardForRole(role: string): AuthDestination | null {
  if (role === "admin") return "/admin/dashboard";
  if (role === "member") return "/member/dashboard";
  return null;
}
