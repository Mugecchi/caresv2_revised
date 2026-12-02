import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { LayoutDashboard, LogIn, Menu, ScrollText } from "lucide-react";
import { apiClient, type RetryableRequestConfig } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth.store";
import { BrandMark } from "@/components/domain/brand-mark";
import { ThemeToggle } from "@/components/domain/theme-toggle";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const VISIT_SESSION_KEY = "cares_visit_logged";

function usePublicVisitTelemetry(): void {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      if (window.sessionStorage.getItem(VISIT_SESSION_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(VISIT_SESSION_KEY, "1");
    } catch {
      // Proceed even if sessionStorage is unavailable in private browsing.
    }

    void apiClient
      .post("/public/visits", {}, { _skipAuthRefresh: true } as RetryableRequestConfig)
      .catch(() => {
        // Telemetry failures are intentionally silent on the public portal.
      });
  }, []);
}

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const authStatus = useAuthStore((state) => state.status);
  const isAuthenticated = authStatus === "authenticated";

  usePublicVisitTelemetry();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isDirectoryActive =
    location.pathname === "/" || location.pathname.startsWith("/ordinances");

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md"
      >
        Skip to main content
      </a>

      {/* Institutional 2px Civic Navy stripe */}
      <div className="h-0.5 w-full bg-primary" aria-hidden="true" />

      <header className="sticky top-0 z-30 border-b border-border bg-card shadow-xs">
        <div className="mx-auto flex h-[60px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label="Cauayan City CARES Public Records Portal Home"
          >
            <BrandMark subtitle="Cauayan City Records Portal" />
          </Link>

          <nav
            aria-label="Public portal navigation"
            className="hidden items-center gap-5 md:flex"
          >
            <NavLink
              to="/"
              className={cn(
                "inline-flex h-[60px] items-center border-b-2 px-1 text-sm font-medium transition-colors duration-150",
                isDirectoryActive
                  ? "border-primary text-primary font-semibold"
                  : "border-transparent text-subtle-foreground hover:text-foreground"
              )}
            >
              Records Directory
            </NavLink>

            <ThemeToggle />

            {isAuthenticated ? (
              <Link
                to="/admin/dashboard"
                className={cn(buttonVariants({ variant: "subtle", size: "sm" }), "h-9")}
              >
                <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Backoffice Console</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9")}
              >
                <LogIn className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Staff Sign In</span>
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <Button
              variant="outline"
              size="md"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="min-h-[44px] px-3"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Menu</span>
            </Button>
          </div>
        </div>
      </header>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>CARES Portal</SheetTitle>
            <SheetDescription>Public legislative records navigation</SheetDescription>
          </SheetHeader>

          <nav aria-label="Mobile public navigation" className="flex flex-col gap-1.5 p-4">
            <Link
              to="/"
              className={cn(
                "flex min-h-[44px] items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors",
                isDirectoryActive
                  ? "bg-primary-subtle text-primary font-semibold"
                  : "text-subtle-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <ScrollText className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Records Directory</span>
            </Link>

            {isAuthenticated ? (
              <Link
                to="/admin/dashboard"
                className="flex min-h-[44px] items-center gap-2.5 rounded-md px-3 text-sm font-medium text-subtle-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Backoffice Console</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="flex min-h-[44px] items-center gap-2.5 rounded-md px-3 text-sm font-medium text-subtle-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <LogIn className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Staff Sign In</span>
              </Link>
            )}
          </nav>
        </SheetContent>
      </Sheet>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
      >
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              CARES Legislative Records Portal
            </p>
            <p className="max-w-xl text-xs text-muted-foreground leading-relaxed">
              Official public repository of active records and supporting documentation.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <Link
              to="/"
              className="text-subtle-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              Records Directory
            </Link>
            <Link
              to={isAuthenticated ? "/admin/dashboard" : "/login"}
              className="text-subtle-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              {isAuthenticated ? "Backoffice Console" : "Staff Portal"}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
