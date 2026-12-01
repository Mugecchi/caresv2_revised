import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { AlertCircle, Eye, EyeOff, Landmark, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { loginRequestSchema, type LoginRequest } from "@repo/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLoginMutation } from "@/features/auth/hooks/use-auth";
import { isApiClientError } from "@/lib/api-client";

interface LoginLocationState {
  from?: string;
}

function resolveSafeRedirect(candidate: string | null | undefined): string {
  if (!candidate) {
    return "/admin/dashboard";
  }
  if (candidate.startsWith("/admin/") || candidate === "/admin") {
    return candidate === "/admin" ? "/admin/dashboard" : candidate;
  }
  return "/admin/dashboard";
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: {
      username: "",
      password: ""
    }
  });

  const locationState = location.state as LoginLocationState | null;
  const redirectTarget = resolveSafeRedirect(
    searchParams.get("redirect") ?? locationState?.from
  );

  const onSubmit = (values: LoginRequest) => {
    loginMutation.mutate(values, {
      onSuccess: (user) => {
        const displayFirstName = user.firstName.trim() || user.username;
        toast.success(`Signed in as ${displayFirstName}.`);
        navigate(redirectTarget, { replace: true });
      }
    });
  };

  const apiError = loginMutation.isError
    ? isApiClientError(loginMutation.error)
      ? loginMutation.error
      : null
    : null;

  const isRateLimited = apiError?.status === 429;
  const errorMessage = apiError
    ? isRateLimited
      ? apiError.retryAfter
        ? `Too many sign-in attempts. Please wait ${apiError.retryAfter} seconds before trying again.`
        : "Too many sign-in attempts. Please wait a few minutes before trying again."
      : apiError.message
    : loginMutation.isError
      ? "Unable to sign in right now. Please try again."
      : null;

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-col items-start">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
          <Landmark className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h1 className="text-[1.375rem] font-bold tracking-tight text-foreground sm:text-2xl">
          Sign in to CARES Console
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Authorized legislative staff and system administrators only.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-destructive-border bg-destructive-subtle p-3.5 text-sm text-destructive-text"
        >
          {isRateLimited ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold">
              {isRateLimited ? "Sign-in temporarily limited" : "Sign-in failed"}
            </p>
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="login-username" required>
            Username
          </Label>
          <Input
            id="login-username"
            type="text"
            autoComplete="username"
            autoFocus
            placeholder="Enter your username"
            readOnly={loginMutation.isPending}
            aria-invalid={errors.username ? "true" : undefined}
            aria-describedby={errors.username ? "login-username-error" : undefined}
            {...register("username")}
          />
          {errors.username ? (
            <p
              id="login-username-error"
              role="alert"
              className="text-xs font-medium text-destructive-text"
            >
              {errors.username.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="login-password" required>
            Password
          </Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              readOnly={loginMutation.isPending}
              aria-invalid={errors.password ? "true" : undefined}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className="pr-11"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={loginMutation.isPending}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p
              id="login-password-error"
              role="alert"
              className="text-xs font-medium text-destructive-text"
            >
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          size="lg"
          isLoading={loginMutation.isPending}
          loadingLabel="Signing in..."
          className="mt-2 w-full min-h-[44px]"
        >
          Sign In
        </Button>
      </form>

      <p className="mt-6 border-t border-border-subtle pt-4 text-xs leading-relaxed text-muted-foreground">
        Forgot your password? Contact your system administrator for a password reset.
      </p>
    </div>
  );
}
