import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { AnalyticsRange } from "@repo/shared";
import { fetchDashboardAnalytics } from "@/features/dashboard/api/analytics.api";
import { queryKeys } from "@/lib/query-keys";

export function useDashboardAnalytics(range: AnalyticsRange) {
  return useQuery({
    queryKey: queryKeys.analytics.dashboard(range),
    queryFn: () => fetchDashboardAnalytics(range),
    placeholderData: keepPreviousData
  });
}
