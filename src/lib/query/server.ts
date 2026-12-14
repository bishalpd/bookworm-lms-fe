import "server-only";
import { dehydrate } from "@tanstack/react-query";
import { createQueryClient } from "./query-client";
import { currentUserOptions } from "@/features/auth/current-user.query";
import { getCurrentUser } from "@/services/auth/auth.server";

export async function prefetchCurrentUser(userId: number) {
  const client = createQueryClient();
  // Direct server service, not an internal BFF call. React request memoization reuses guard's /me read.
  try {
    await client.prefetchQuery(
      currentUserOptions(userId, () => getCurrentUser()),
    );
    return dehydrate(client);
  } finally {
    client.clear();
  }
}
