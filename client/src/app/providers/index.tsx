import { useEffect, useRef, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ApiSuccessResponse, AuthUser } from "@repo/shared";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});

function AuthBootstrap() {
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) {
      return;
    }
    startedRef.current = true;

    const store = useAuthStore.getState();
    store.setLoading();

    void apiClient
      .get<ApiSuccessResponse<AuthUser>>("/auth/me")
      .then((response) => {
        useAuthStore.getState().setUser(response.data.data);
      })
      .catch(() => {
        useAuthStore.getState().clearUser();
      });
  }, []);

  return null;
}

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthBootstrap />
        {children}
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
