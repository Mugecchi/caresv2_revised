import { useEffect, useRef } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { toast } from "sonner";
import type { CanonicalRole } from "@repo/shared";
import { PageLoaderSkeleton } from "@/components/feedback/loading-skeletons";
import { useAuthStore } from "@/stores/auth.store";

function AuthInitializationScreen() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col justify-center px-4 sm:px-6">
      <PageLoaderSkeleton />
    </div>
  );
}

export function RequireAuth() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const location = useLocation();

  if (!isInitialized) {
    return <AuthInitializationScreen />;
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from: returnTo }} replace />;
  }

  return <Outlet />;
}

export interface RequireRoleProps {
  allowedRoles: readonly CanonicalRole[];
}

export function RequireRole({ allowedRoles }: RequireRoleProps) {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const notifiedRef = useRef(false);

  const isDenied = Boolean(isInitialized && user && !allowedRoles.includes(user.role));

  useEffect(() => {
    if (isDenied && !notifiedRef.current) {
      notifiedRef.current = true;
      toast.info("Access restricted to system administrators.");
    }
  }, [isDenied]);

  if (!isInitialized) {
    return <AuthInitializationScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isDenied) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Outlet />;
}

export function GuestOnly() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  if (!isInitialized) {
    return <AuthInitializationScreen />;
  }

  if (user) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Outlet />;
}
