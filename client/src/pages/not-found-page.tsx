import { Link, useLocation } from "react-router";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { useAuthStore } from "@/stores/auth.store";

export function NotFoundPage() {
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const isAdminPath = location.pathname.startsWith("/admin") && Boolean(user);

  const destination = isAdminPath ? "/admin/dashboard" : "/";
  const buttonLabel = isAdminPath
    ? "Return to Dashboard"
    : "Return to Ordinances Directory";

  return (
    <div className="flex min-h-[70dvh] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <EmptyState
          icon={FileQuestion}
          title="Page not found"
          description="The page you requested does not exist or may have moved."
          action={
            <Button render={<Link to={destination} />}>
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {buttonLabel}
            </Button>
          }
        />
      </div>
    </div>
  );
}
