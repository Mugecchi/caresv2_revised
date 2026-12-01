import type {
  AnalyticsRange,
  AuditLogsQueryInput,
  BackofficeOrdinancesQueryInput,
  PublicOrdinancesQueryInput,
  SponsorsQueryInput,
  UsersQueryInput
} from "@repo/shared";

export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => ["auth", "me"] as const
  },
  publicOrdinances: {
    all: ["public-ordinances"] as const,
    lists: () => ["public-ordinances", "list"] as const,
    list: (params?: PublicOrdinancesQueryInput) =>
      ["public-ordinances", "list", params ?? {}] as const,
    detail: (id: number | string) => ["public-ordinances", "detail", Number(id)] as const,
    facets: () => ["public-ordinances", "facets"] as const
  },
  analytics: {
    all: ["analytics"] as const,
    dashboard: (range: AnalyticsRange) => ["analytics", "dashboard", range] as const
  },
  ordinances: {
    all: ["ordinances"] as const,
    lists: () => ["ordinances", "list"] as const,
    list: (params?: BackofficeOrdinancesQueryInput) =>
      ["ordinances", "list", params ?? {}] as const,
    detail: (id: number | string) => ["ordinances", "detail", Number(id)] as const
  },
  documentationReports: {
    all: ["documentation-reports"] as const,
    byOrdinance: (ordinanceId: number | string) =>
      ["documentation-reports", "ordinance", Number(ordinanceId)] as const
  },
  sponsors: {
    all: ["sponsors"] as const,
    lists: () => ["sponsors", "list"] as const,
    list: (params?: SponsorsQueryInput) => ["sponsors", "list", params ?? {}] as const,
    activeOptions: () => ["sponsors", "active-options"] as const
  },
  auditLogs: {
    all: ["audit-logs"] as const,
    lists: () => ["audit-logs", "list"] as const,
    list: (params?: AuditLogsQueryInput) => ["audit-logs", "list", params ?? {}] as const
  },
  users: {
    all: ["users"] as const,
    lists: () => ["users", "list"] as const,
    list: (params?: UsersQueryInput) => ["users", "list", params ?? {}] as const,
    detail: (id: number | string) => ["users", "detail", Number(id)] as const
  }
} as const;
