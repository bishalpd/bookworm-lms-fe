"use client";
import { useCurrentUser } from "@/features/auth/use-current-user";

/** Real API read supported today: authenticated user's safe profile via /api/auth/me.
 * An arbitrary admin user-detail lookup is intentionally not implied by this hook.
 */
export function useUser() {
  return useCurrentUser();
}
