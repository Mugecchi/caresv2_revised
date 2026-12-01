import type {
  AdminResetPasswordBody,
  ApiPaginatedResponse,
  ApiSuccessResponse,
  CreateUserInput,
  UpdateUserInput,
  UserDto,
  UsersQueryInput
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function fetchUsers(
  params: UsersQueryInput
): Promise<ApiPaginatedResponse<UserDto>> {
  const response = await apiClient.get<ApiPaginatedResponse<UserDto>>("/users", {
    params
  });
  return response.data;
}

export async function createUserRequest(
  payload: CreateUserInput,
  avatarFile: File | null
): Promise<UserDto> {
  const formData = new FormData();
  formData.append("username", payload.username);
  formData.append("password", payload.password);
  formData.append("role", payload.role);
  formData.append("firstName", payload.firstName);
  formData.append("middleName", payload.middleName ?? "");
  formData.append("lastName", payload.lastName);
  formData.append("office", payload.office);
  formData.append("email", payload.email);
  if (avatarFile) {
    formData.append("avatar", avatarFile);
  }
  const response = await apiClient.post<ApiSuccessResponse<UserDto>>(
    "/users",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function updateUserRequest(
  id: number,
  payload: UpdateUserInput,
  avatarFile: File | null
): Promise<UserDto> {
  const formData = new FormData();
  if (payload.username !== undefined) formData.append("username", payload.username);
  if (payload.role !== undefined) formData.append("role", payload.role);
  if (payload.firstName !== undefined) formData.append("firstName", payload.firstName);
  if (payload.middleName !== undefined) formData.append("middleName", payload.middleName);
  if (payload.lastName !== undefined) formData.append("lastName", payload.lastName);
  if (payload.office !== undefined) formData.append("office", payload.office);
  if (payload.email !== undefined) formData.append("email", payload.email);
  if (payload.removeAvatar !== undefined) {
    formData.append("removeAvatar", String(payload.removeAvatar));
  }
  if (avatarFile) {
    formData.append("avatar", avatarFile);
  }
  const response = await apiClient.patch<ApiSuccessResponse<UserDto>>(
    `/users/${id}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function resetUserPasswordRequest(
  id: number,
  payload: AdminResetPasswordBody
): Promise<void> {
  await apiClient.post<ApiSuccessResponse<null>>(`/users/${id}/reset-password`, payload);
}

export async function deleteUserRequest(id: number): Promise<{ id: number }> {
  const response = await apiClient.delete<ApiSuccessResponse<{ id: number }>>(
    `/users/${id}`
  );
  return response.data.data;
}
