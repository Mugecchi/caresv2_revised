import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type { PublicOrdinancesQueryInput } from "@repo/shared";
import {
  fetchPublicFacets,
  fetchPublicOrdinanceDetail,
  fetchPublicOrdinances,
  recordPublicVisit
} from "@/features/public-portal/api/public-portal.api";
import { isApiClientError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";

export function usePublicOrdinances(params: PublicOrdinancesQueryInput) {
  return useQuery({
    queryKey: queryKeys.publicOrdinances.list(params),
    queryFn: () => fetchPublicOrdinances(params),
    placeholderData: keepPreviousData
  });
}

export function usePublicFacets() {
  return useQuery({
    queryKey: queryKeys.publicOrdinances.facets(),
    queryFn: fetchPublicFacets,
    staleTime: 5 * 60_000
  });
}

export function usePublicOrdinanceDetail(id: number | null) {
  return useQuery({
    queryKey: queryKeys.publicOrdinances.detail(id ?? 0),
    queryFn: () => {
      if (id === null) {
        throw new Error("Invalid ordinance identifier.");
      }
      return fetchPublicOrdinanceDetail(id);
    },
    enabled: id !== null && Number.isInteger(id) && id > 0,
    retry: (failureCount, error) => {
      if (isApiClientError(error) && (error.status === 404 || error.status === 400)) {
        return false;
      }
      return failureCount < 1;
    }
  });
}

export function useRecordPublicVisit() {
  return useMutation({
    mutationFn: recordPublicVisit
  });
}
