import type {
  AnalyticsDashboardResponse,
  AnalyticsRange,
  ApiSuccessResponse
} from "@repo/shared";
import { apiClient } from "@/lib/api-client";

export async function fetchDashboardAnalytics(
  range: AnalyticsRange
): Promise<AnalyticsDashboardResponse> {
  const response = await apiClient.get<ApiSuccessResponse<AnalyticsDashboardResponse>>(
    "/analytics/dashboard",
    {
      params: { range }
    }
  );
  return response.data.data;
}
