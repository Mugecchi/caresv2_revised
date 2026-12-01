import type {
  ApiPaginatedResponse,
  ApiSuccessResponse,
  CreateSponsorInput,
  SponsorDto,
  SponsorsQueryInput,
  UpdateSponsorInput
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function fetchSponsors(
  params: SponsorsQueryInput
): Promise<ApiPaginatedResponse<SponsorDto>> {
  const response = await apiClient.get<ApiPaginatedResponse<SponsorDto>>("/sponsors", {
    params
  });
  return response.data;
}

export async function createSponsorRequest(
  payload: CreateSponsorInput
): Promise<SponsorDto> {
  const response = await apiClient.post<ApiSuccessResponse<SponsorDto>>(
    "/sponsors",
    payload
  );
  return response.data.data;
}

export async function updateSponsorRequest(
  sponsorId: number,
  payload: UpdateSponsorInput
): Promise<SponsorDto> {
  const response = await apiClient.patch<ApiSuccessResponse<SponsorDto>>(
    `/sponsors/${sponsorId}`,
    payload
  );
  return response.data.data;
}

export async function toggleSponsorStatusRequest(
  sponsorId: number,
  isActive: boolean
): Promise<SponsorDto> {
  const response = await apiClient.patch<ApiSuccessResponse<SponsorDto>>(
    `/sponsors/${sponsorId}/status`,
    { isActive }
  );
  return response.data.data;
}

export async function deleteSponsorRequest(
  sponsorId: number
): Promise<{ sponsorId: number }> {
  const response = await apiClient.delete<ApiSuccessResponse<{ sponsorId: number }>>(
    `/sponsors/${sponsorId}`
  );
  return response.data.data;
}
