import { getAdminSessionAction } from "@/features/auth/auth.actions";
import { privateJson, routeError } from "@/lib/http/route-response";
import { HttpError } from "@/lib/http/http-error";
export const dynamic = "force-dynamic";
export async function GET() {
  const result = await getAdminSessionAction();
  if (!result.ok) return routeError(new HttpError(result.error));
  return privateJson(result.data);
}
