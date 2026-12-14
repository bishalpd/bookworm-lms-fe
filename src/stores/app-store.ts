import { createStore } from "zustand/vanilla";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import type { CurrentUser } from "@/features/auth/auth.types";
export type CatalogTab = "borrowed" | "overdue";
interface AppState {
  user: CurrentUser | null;
  catalogTab: CatalogTab;
  memberCart: { userId: number | null; ids: number[] };
  toggleCart: (userId: number, id: number) => void;
  removeCartItem: (id: number) => void;
  clearCart: () => void;
  setUser: (user: CurrentUser | null) => void;
  setCatalogTab: (tab: CatalogTab) => void;
  reset: () => void;
}
export function createAppStore() {
  return createStore<AppState>()(
    devtools(
      persist(
        (set) => ({
          user: null,
          catalogTab: "borrowed",
          memberCart: { userId: null, ids: [] },
          toggleCart: (userId, id) =>
            set(
              (state) => {
                const ids =
                  state.memberCart.userId === userId
                    ? state.memberCart.ids
                    : [];
                return {
                  memberCart: {
                    userId,
                    ids: ids.includes(id)
                      ? ids.filter((value) => value !== id)
                      : [...ids, id],
                  },
                };
              },
              false,
              "cart/toggle",
            ),
          removeCartItem: (id) =>
            set(
              (state) => ({
                memberCart: {
                  ...state.memberCart,
                  ids: state.memberCart.ids.filter((value) => value !== id),
                },
              }),
              false,
              "cart/remove",
            ),
          clearCart: () =>
            set({ memberCart: { userId: null, ids: [] } }, false, "cart/clear"),
          setUser: (user) =>
            set(
              (state) => ({
                user,
                ...(state.user?.id !== user?.id
                  ? { memberCart: { userId: null, ids: [] } }
                  : {}),
              }),
              false,
              "user/verified",
            ),
          setCatalogTab: (catalogTab) =>
            set({ catalogTab }, false, "catalog/selectTab"),
          reset: () =>
            set(
              {
                user: null,
                catalogTab: "borrowed",
                memberCart: { userId: null, ids: [] },
              },
              false,
              "session/clear",
            ),
        }),
        {
          name: "bookworm-ui",
          version: 1,
          storage: createJSONStorage(() =>
            typeof window === "undefined"
              ? { getItem: () => null, setItem: () => {}, removeItem: () => {} }
              : window.localStorage,
          ),
          skipHydration: true,
          // User identity is in memory only. Never restore authentication from browser storage.
          partialize: (state) => ({ catalogTab: state.catalogTab }),
          merge: (persisted, current) => {
            const tab = (persisted as { catalogTab?: unknown } | null)
              ?.catalogTab;
            return {
              ...current,
              catalogTab: tab === "overdue" ? "overdue" : "borrowed",
            };
          },
        },
      ),
      { name: "BookWorm UI", enabled: process.env.NODE_ENV === "development" },
    ),
  );
}
export type AppStore = ReturnType<typeof createAppStore>;
