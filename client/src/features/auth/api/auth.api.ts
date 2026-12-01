import type { ApiSuccessResponse, AuthUser, LoginRequest } from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function loginRequest(payload: LoginRequest): Promise<AuthUser> {
  const response = await apiClient.post<ApiSuccessResponse<AuthUser>>(
    "/auth/login",
    payload
  );
  return response.data.data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post<ApiSuccessResponse<null>>("/auth/logout");
}

export async function getMeRequest(): Promise<AuthUser> {
  const response = await apiClient.get<ApiSuccessResponse<AuthUser>>("/auth/me");
  return response.data.data;
}

export async function refreshAuthRequest(): Promise<AuthUser> {
  const response = await apiClient.post<ApiSuccessResponse<AuthUser>>("/auth/refresh");
  return response.data.data;
}
