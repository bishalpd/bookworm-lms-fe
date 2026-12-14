/** Verified against FastAPI OpenAPI and routers/auth.py. */
export const authApi = {
  register: "/api/v1/auth/register",
  login: "/api/v1/auth/login",
  me: "/api/v1/auth/me",
  changePassword: "/api/v1/auth/change-password",
} as const;
/** Next.js BFF routes, not backend endpoint names. */
export const authBff = {
  me: "/auth/me",
  clearSession: "/auth/clear-session",
  adminSession: "/admin/session",
} as const;
