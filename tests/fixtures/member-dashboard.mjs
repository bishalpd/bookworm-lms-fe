import { verifyFixtureToken } from "./tokens.ts";
import { dashboardFor } from "./member-catalog.mjs";
export function handleMemberDashboard(request, send) {
  if (request.url.split("?")[0] !== "/api/v1/dashboard/member") return false;
  const subject = verifyFixtureToken(
    request.headers.authorization?.replace("Bearer ", ""),
  );
  if (!subject) {
    send(401, "Unauthenticated");
    return true;
  }
  if (subject === "admin-reader") {
    send(403, "Forbidden");
    return true;
  }
  const id = subject === "member-reader" ? 2 : subject === "reader-a" ? 3 : 4;
  send(200, "Member dashboard retrieved successfully", {
    ...dashboardFor(id),
    private_test_field: "must-be-stripped",
  });
  return true;
}
