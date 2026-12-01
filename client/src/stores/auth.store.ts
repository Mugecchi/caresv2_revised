import { create } from "zustand";
import type { AuthUser } from "@repo/shared";

export type AuthStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

const SIDEBAR_STORAGE_KEY = "cares_sidebar_collapsed";

function readInitialSidebarCollapsed(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function writeSidebarCollapsed(collapsed: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "true" : "false");
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

interface AuthStoreState {
  user: AuthUser | null;
  status: AuthStatus;
  isInitialized: boolean;
  sidebarCollapsed: boolean;
  setLoading: () => void;
  setInitialized: (initialized: boolean) => void;
  setUser: (user: AuthUser) => void;
  clearUser: () => void;
  clearAuth: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useAuthStore = create<AuthStoreState>((set) => ({
  user: null,
  status: "idle",
  isInitialized: false,
  sidebarCollapsed: readInitialSidebarCollapsed(),
  setLoading: () =>
    set((state) => (state.status === "authenticated" ? state : { status: "loading" })),
  setInitialized: (initialized) =>
    set((state) => ({
      isInitialized: initialized,
      status:
        initialized && state.status === "idle"
          ? state.user
            ? "authenticated"
            : "unauthenticated"
          : state.status
    })),
  setUser: (user) => set({ user, status: "authenticated", isInitialized: true }),
  clearUser: () => set({ user: null, status: "unauthenticated", isInitialized: true }),
  clearAuth: () => set({ user: null, status: "unauthenticated", isInitialized: true }),
  toggleSidebar: () =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      writeSidebarCollapsed(next);
      return { sidebarCollapsed: next };
    }),
  setSidebarCollapsed: (collapsed) => {
    writeSidebarCollapsed(collapsed);
    set({ sidebarCollapsed: collapsed });
  }
}));
