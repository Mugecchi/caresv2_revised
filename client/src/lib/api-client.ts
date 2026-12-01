import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiErrorResponse, ApiSuccessResponse, AuthUser } from "@repo/shared";
import { env } from "@/lib/env";
import { useAuthStore } from "@/stores/auth.store";

export interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _skipAuthRefresh?: boolean;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;
  readonly retryAfter?: number;

  constructor(
    message: string,
    status: number,
    options?: {
      errors?: Record<string, string[]>;
      retryAfter?: number;
    }
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = options?.errors;
    this.retryAfter = options?.retryAfter;
  }
}

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  headers: {
    Accept: "application/json"
  }
});

let activeRefreshPromise: Promise<AuthUser | null> | null = null;

function shouldSkipRefresh(config: RetryableRequestConfig | undefined): boolean {
  if (!config) {
    return true;
  }
  if (config._retry || config._skipAuthRefresh) {
    return true;
  }
  const url = config.url ?? "";
  return (
    url.includes("/auth/login") ||
    url.includes("/auth/refresh") ||
    url.includes("/auth/logout")
  );
}

function isApiErrorPayload(value: unknown): value is ApiErrorResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return record.success === false && typeof record.message === "string";
}

function parseRetryAfter(headerValue: unknown): number | undefined {
  if (typeof headerValue === "number" && Number.isFinite(headerValue) && headerValue > 0) {
    return Math.ceil(headerValue);
  }
  if (typeof headerValue === "string") {
    const parsed = Number.parseInt(headerValue, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return undefined;
}

function toApiClientError(error: AxiosError<ApiErrorResponse>): ApiClientError {
  const status = error.response?.status ?? 0;
  const data: unknown = error.response?.data;
  const retryAfter = parseRetryAfter(error.response?.headers?.["retry-after"]);

  if (isApiErrorPayload(data) && data.message.trim().length > 0) {
    return new ApiClientError(data.message, status, {
      errors: data.errors,
      retryAfter
    });
  }

  if (status === 413) {
    return new ApiClientError("The selected file exceeds the maximum allowed size.", status);
  }
  if (status === 415) {
    return new ApiClientError("The selected file format is not supported.", status);
  }
  if (status === 429) {
    return new ApiClientError(
      "Too many requests. Please wait a moment and try again.",
      status,
      { retryAfter }
    );
  }
  if (!error.response) {
    return new ApiClientError(
      "Unable to reach the server. Check your connection and try again.",
      0
    );
  }

  return new ApiClientError(
    error.message || "An unexpected error occurred. Please try again.",
    status,
    { retryAfter }
  );
}

async function refreshSession(): Promise<AuthUser | null> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = apiClient
      .post<ApiSuccessResponse<AuthUser>>(
        "/auth/refresh",
        undefined,
        { _skipAuthRefresh: true } as RetryableRequestConfig
      )
      .then((response) => {
        const user = response.data.data;
        useAuthStore.getState().setUser(user);
        return user;
      })
      .catch(() => {
        useAuthStore.getState().clearUser();
        return null;
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

function redirectToLoginIfProtected(): void {
  if (typeof window === "undefined") {
    return;
  }

  const { pathname, search } = window.location;
  if (!pathname.startsWith("/admin")) {
    return;
  }

  const target = `${pathname}${search}`;
  const loginUrl = `/login?redirect=${encodeURIComponent(target)}`;
  if (window.location.pathname !== "/login") {
    window.location.replace(loginUrl);
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status;
    const originalConfig = error.config as RetryableRequestConfig | undefined;

    if (status === 401 && originalConfig && !shouldSkipRefresh(originalConfig)) {
      originalConfig._retry = true;
      const refreshedUser = await refreshSession();

      if (refreshedUser) {
        return apiClient(originalConfig);
      }

      redirectToLoginIfProtected();
    }

    if (axios.isAxiosError(error)) {
      return Promise.reject(toApiClientError(error));
    }

    return Promise.reject(error);
  }
);

export function getApiErrorStatus(error: unknown): number | undefined {
  if (isApiClientError(error)) {
    return error.status || undefined;
  }
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  return undefined;
}

export function getApiFieldErrors(
  error: unknown
): Record<string, string[]> | undefined {
  if (isApiClientError(error)) {
    return error.errors;
  }
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (isApiErrorPayload(data) && data.errors) {
      return data.errors;
    }
  }
  return undefined;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "An unexpected error occurred. Please try again."
): string {
  if (isApiClientError(error) && error.message.trim().length > 0) {
    return error.message;
  }

  if (axios.isAxiosError(error)) {
    return toApiClientError(error).message;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}
