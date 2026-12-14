"use client";
import { createContext, useContext, useLayoutEffect, useState } from "react";
import { useStore } from "zustand";
import { createAppStore, type AppStore } from "@/stores/app-store";
const Context = createContext<AppStore | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(createAppStore);
  useLayoutEffect(() => {
    void store.persist?.rehydrate();
    return () => store.devtools?.cleanup();
  }, [store]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useAppStore<T>(
  selector: (state: ReturnType<AppStore["getState"]>) => T,
) {
  const store = useContext(Context);
  if (!store) throw new Error("StoreProvider is required");
  return useStore(store, selector);
}
