"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createQueryClient,
  clearOtherAccountData,
} from "@/lib/query/query-client";
import type { QueryScope } from "@/lib/query/query-keys";
import { AUTH_EXPIRED_EVENT } from "@/lib/http/browser-client";
import { useAppStore } from "./StoreProvider";

const ScopeContext = createContext<QueryScope>({
  userId: null,
  source: "live",
});
export function useQueryScope() {
  return useContext(ScopeContext);
}
export function QueryScopeProvider({
  userId,
  source,
  children,
}: {
  userId: number;
  source: QueryScope["source"];
  children: React.ReactNode;
}) {
  const client = useQueryClient();
  const scope = useMemo(() => ({ userId, source }), [userId, source]);
  useEffect(() => {
    // Preserve the new account's hydrated data while removing any former identity's cache.
    clearOtherAccountData(client, userId);
  }, [client, userId]);
  return (
    <ScopeContext.Provider value={scope}>{children}</ScopeContext.Provider>
  );
}
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(createQueryClient);
  const router = useRouter();
  const reset = useAppStore((state) => state.reset);
  useEffect(() => {
    const expired = () => {
      client.clear();
      reset();
      if (!["/sign-in", "/sign-up"].includes(window.location.pathname)) {
        router.replace("/sign-in");
        router.refresh();
      }
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, expired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expired);
  }, [client, router, reset]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
