import { Link, useLocation } from "react-router";
import { FileQuestion } from "lucide-react";
import { useAuthStore } from "@/stores/auth.store";
import { EmptyState } from "@/components/feedback/empty-state";
import { buttonVariants } from "@/components/ui/button-variants";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function NotFoundPage() {
  const location = useLocation();
  const status = useAuthStore((state) => state.status);
  const isBackofficeContext =
    location.pathname.startsWith("/admin") && status === "authenticated";

  const returnTo = isBackofficeContext ? "/admin/dashboard" : "/";
  const returnLabel = isBackofficeContext
    ? "Return to Dashboard"
    : "Return to Ordinances Directory";

  return (
    <div className="mx-auto my-12 w-full max-w-md px-4 sm:my-16">
      <Card>
        <CardContent className="p-6 sm:p-8">
          <EmptyState
            icon={FileQuestion}
            title="Page not found"
            description="The page you requested does not exist or may have moved."
            compact
            action={
              <Link
                to={returnTo}
                className={cn(buttonVariants({ variant: "default", size: "md" }))}
              >
                {returnLabel}
              </Link>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
