import type {
  ApiPaginatedResponse,
  ApiSuccessResponse,
  BackofficeOrdinancesQueryInput,
  CreateOrdinanceInput,
  DocumentationReportDto,
  OcrExtractResponse,
  OrdinanceDeleteResult,
  OrdinanceDetail,
  OrdinanceSummary,
  UpdateOrdinanceInput
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function fetchBackofficeOrdinances(
  params: BackofficeOrdinancesQueryInput
): Promise<ApiPaginatedResponse<OrdinanceSummary>> {
  const response = await apiClient.get<ApiPaginatedResponse<OrdinanceSummary>>(
    "/ordinances",
    { params }
  );
  return response.data;
}

export async function fetchBackofficeOrdinanceDetail(
  id: number
): Promise<OrdinanceDetail> {
  const response = await apiClient.get<ApiSuccessResponse<OrdinanceDetail>>(
    `/ordinances/${id}`
  );
  return response.data.data;
}

function appendOrdinanceFields(
  formData: FormData,
  payload: Partial<CreateOrdinanceInput & UpdateOrdinanceInput>
): void {
  const entries: Array<[string, string | boolean | null | undefined]> = [
    ["title", payload.title],
    ["number", payload.number],
    ["documentType", payload.documentType],
    ["status", payload.status],
    ["dateIssued", payload.dateIssued],
    ["dateEffectivity", payload.dateEffectivity],
    ["sponsor", payload.sponsor],
    ["relatedOrdinances", payload.relatedOrdinances],
    ["details", payload.details],
    ["removeFile", payload.removeFile]
  ];

  for (const [key, value] of entries) {
    if (value === undefined) continue;
    formData.append(key, value === null ? "" : String(value));
  }
}

export async function createOrdinanceRequest(
  payload: CreateOrdinanceInput,
  file: File | null
): Promise<OrdinanceDetail> {
  const formData = new FormData();
  appendOrdinanceFields(formData, payload);
  if (file) {
    formData.append("file", file);
  }
  const response = await apiClient.post<ApiSuccessResponse<OrdinanceDetail>>(
    "/ordinances",
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function updateOrdinanceRequest(
  id: number,
  payload: UpdateOrdinanceInput,
  file: File | null
): Promise<OrdinanceDetail> {
  const formData = new FormData();
  appendOrdinanceFields(formData, payload);
  if (file) {
    formData.append("file", file);
  }
  const response = await apiClient.patch<ApiSuccessResponse<OrdinanceDetail>>(
    `/ordinances/${id}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function softDeleteOrdinanceRequest(
  id: number
): Promise<OrdinanceDeleteResult> {
  const response = await apiClient.delete<ApiSuccessResponse<OrdinanceDeleteResult>>(
    `/ordinances/${id}`
  );
  return response.data.data;
}

export async function restoreOrdinanceRequest(
  id: number
): Promise<OrdinanceDeleteResult> {
  const response = await apiClient.post<ApiSuccessResponse<OrdinanceDeleteResult>>(
    `/ordinances/${id}/restore`
  );
  return response.data.data;
}

export async function uploadDocumentationReportRequest(
  ordinanceId: number,
  relatedDocuments: string,
  file: File
): Promise<DocumentationReportDto> {
  const formData = new FormData();
  formData.append("relatedDocuments", relatedDocuments);
  formData.append("file", file);
  const response = await apiClient.post<ApiSuccessResponse<DocumentationReportDto>>(
    `/ordinances/${ordinanceId}/documentation-reports`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function updateDocumentationReportRequest(
  reportId: number,
  relatedDocuments: string,
  file: File | null
): Promise<DocumentationReportDto> {
  const formData = new FormData();
  formData.append("relatedDocuments", relatedDocuments);
  if (file) {
    formData.append("file", file);
  }
  const response = await apiClient.patch<ApiSuccessResponse<DocumentationReportDto>>(
    `/documentation-reports/${reportId}`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return response.data.data;
}

export async function deleteDocumentationReportRequest(
  reportId: number
): Promise<{ id: number }> {
  const response = await apiClient.delete<ApiSuccessResponse<{ id: number }>>(
    `/documentation-reports/${reportId}`
  );
  return response.data.data;
}

export async function extractOrdinanceOcrRequest(
  file: File
): Promise<OcrExtractResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const response = await apiClient.post<ApiSuccessResponse<OcrExtractResponse>>(
    "/ordinances/ocr-extract",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 60_000
    }
  );
  return response.data.data;
}
