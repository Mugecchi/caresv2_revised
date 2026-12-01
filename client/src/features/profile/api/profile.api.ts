import type {
  ApiSuccessResponse,
  AuthUser,
  ChangePasswordRequest,
  UpdateProfileInput
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function updateOwnProfileRequest(
  payload: UpdateProfileInput
): Promise<AuthUser> {
  const response = await apiClient.patch<ApiSuccessResponse<AuthUser>>(
    "/auth/profile",
    payload
  );
  return response.data.data;
}

export async function uploadOwnAvatarRequest(file: File): Promise<AuthUser> {
  const formData = new FormData();
  formData.append("avatar", file);
  const response = await apiClient.post<ApiSuccessResponse<AuthUser>>(
    "/auth/profile/avatar",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function changeOwnPasswordRequest(
  payload: ChangePasswordRequest
): Promise<void> {
  await apiClient.post<ApiSuccessResponse<null>>("/auth/change-password", payload);
}
