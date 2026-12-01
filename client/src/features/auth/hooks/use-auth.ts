import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { LoginRequest } from "@repo/shared";
import { loginRequest, logoutRequest } from "@/features/auth/api/auth.api";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/stores/auth.store";

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  return useMutation({
    mutationFn: (payload: LoginRequest) => loginRequest(payload),
    onSuccess: (user) => {
      setUser(user);
      setInitialized(true);
      queryClient.setQueryData(queryKeys.auth.me(), user);
    }
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useMutation({
    mutationFn: () => logoutRequest(),
    onSettled: () => {
      clearAuth();
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      queryClient.removeQueries({ queryKey: queryKeys.ordinances.all });
      queryClient.removeQueries({ queryKey: queryKeys.sponsors.all });
      queryClient.removeQueries({ queryKey: queryKeys.auditLogs.all });
      queryClient.removeQueries({ queryKey: queryKeys.users.all });
      queryClient.removeQueries({ queryKey: queryKeys.analytics.all });
      toast.success("Signed out successfully.");
    }
  });
}
