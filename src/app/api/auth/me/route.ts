import { getCurrentUser } from "@/services/auth/auth.server";
import { privateJson, routeError } from "@/lib/http/route-response";
import { normalizeHttpError } from "@/lib/http/http-error";
import { deleteSession } from "@/lib/auth/session";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    return privateJson(await getCurrentUser({ signal: request.signal }));
  } catch (error) {
    if ([401, 403].includes(normalizeHttpError(error).status))
      await deleteSession();
    return routeError(error);
  }
}
