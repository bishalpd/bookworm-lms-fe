import { managementRoute } from "@/services/management/management.server";
type Context = { params: Promise<{ id: string }> };
async function handle(request: Request, context: Context) {
  return managementRoute(request, "branches", (await context.params).id);
}
export { handle as GET, handle as PATCH, handle as DELETE };
