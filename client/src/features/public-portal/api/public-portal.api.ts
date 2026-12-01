import type {
  ApiPaginatedResponse,
  ApiSuccessResponse,
  PublicOrdinanceDetail,
  PublicOrdinanceFacets,
  PublicOrdinanceListItem,
  PublicOrdinancesQueryInput,
  VisitRecordResponse
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function fetchPublicOrdinances(
  params: PublicOrdinancesQueryInput
): Promise<ApiPaginatedResponse<PublicOrdinanceListItem>> {
  const response = await apiClient.get<ApiPaginatedResponse<PublicOrdinanceListItem>>(
    "/public/ordinances",
    { params }
  );
  return response.data;
}

export async function fetchPublicFacets(): Promise<PublicOrdinanceFacets> {
  const response = await apiClient.get<ApiSuccessResponse<PublicOrdinanceFacets>>(
    "/public/ordinances/filters"
  );
  return response.data.data;
}

export async function fetchPublicOrdinanceDetail(
  id: number
): Promise<PublicOrdinanceDetail> {
  const response = await apiClient.get<ApiSuccessResponse<PublicOrdinanceDetail>>(
    `/public/ordinances/${id}`
  );
  return response.data.data;
}

export async function recordPublicVisit(): Promise<VisitRecordResponse> {
  const response = await apiClient.post<ApiSuccessResponse<VisitRecordResponse>>(
    "/public/visits",
    {}
  );
  return response.data.data;
}
