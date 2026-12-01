import { Link, Outlet } from "react-router";
import { ArrowLeft } from "lucide-react";

export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <div className="h-0.5 w-full bg-primary" aria-hidden="true" />

      <div className="flex flex-1 flex-col justify-between px-4 py-8 sm:px-6">
        <div className="mx-auto w-full max-w-[420px]">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md text-sm font-medium text-subtle-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Public Ordinances Portal</span>
          </Link>
        </div>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto my-6 w-full max-w-[420px] outline-none"
        >
          <Outlet />
        </main>

        <footer className="mx-auto w-full max-w-[420px] text-center">
          <p className="text-xs text-muted-foreground">
            CARES Legislative &amp; Ordinances Management System
          </p>
        </footer>
      </div>
    </div>
  );
}
