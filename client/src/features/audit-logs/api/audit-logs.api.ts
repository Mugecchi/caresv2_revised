import type {
  ApiPaginatedResponse,
  ApiSuccessResponse,
  AuditLogDto,
  AuditLogsExportQueryInput,
  AuditLogsQueryInput
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";
import { buildApiUrl } from "@/lib/env";

export async function fetchAuditLogs(
  params: AuditLogsQueryInput
): Promise<ApiPaginatedResponse<AuditLogDto>> {
  const response = await apiClient.get<ApiPaginatedResponse<AuditLogDto>>("/audit-logs", {
    params
  });
  return response.data;
}

export function buildAuditLogsExportUrl(params: AuditLogsExportQueryInput): string {
  const search = new URLSearchParams();
  if (params.search) search.set("search", String(params.search));
  if (params.userId !== undefined && params.userId !== "") {
    search.set("userId", String(params.userId));
  }
  if (params.ordinanceId !== undefined && params.ordinanceId !== "") {
    search.set("ordinanceId", String(params.ordinanceId));
  }
  if (params.dateFrom) search.set("dateFrom", String(params.dateFrom));
  if (params.dateTo) search.set("dateTo", String(params.dateTo));
  if (params.includeArchived) search.set("includeArchived", params.includeArchived);
  const qs = search.toString();
  return buildApiUrl(`/audit-logs/export${qs ? `?${qs}` : ""}`);
}

export async function archiveAuditLogRequest(
  id: number
): Promise<{ id: number; deletedAt: string }> {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ id: number; deletedAt: string }>
  >(`/audit-logs/${id}/archive`);
  return response.data.data;
}

export async function restoreAuditLogRequest(
  id: number
): Promise<{ id: number; deletedAt: null }> {
  const response = await apiClient.patch<
    ApiSuccessResponse<{ id: number; deletedAt: null }>
  >(`/audit-logs/${id}/restore`);
  return response.data.data;
}
