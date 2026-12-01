import { z } from "zod";

export const ANALYTICS_RANGES = ["7d", "30d", "90d", "12m", "all"] as const;

export const analyticsRangeSchema = z.enum(ANALYTICS_RANGES);

export const analyticsDashboardQuerySchema = z.object({
  range: analyticsRangeSchema.default("30d")
});

export const analyticsQuerySchema = analyticsDashboardQuerySchema;

export const analyticsKpisSchema = z.object({
  activeOrdinances: z.number().int().min(0),
  deletedOrdinances: z.number().int().min(0),
  totalDownloads: z.number().int().min(0),
  totalDocumentationReports: z.number().int().min(0),
  activeSponsors: z.number().int().min(0),
  totalVisits: z.number().int().min(0),
  periodVisits: z.number().int().min(0)
});

export const analyticsBreakdownItemSchema = z.object({
  label: z.string(),
  count: z.number().int().min(0)
});

export const analyticsTrafficPointSchema = z.object({
  date: z.string(),
  visits: z.number().int().min(0)
});

export const analyticsTopOrdinanceSchema = z.object({
  id: z.number().int().positive(),
  number: z.string().nullable(),
  title: z.string().nullable(),
  documentType: z.string().nullable(),
  status: z.string().nullable(),
  downloadCount: z.number().int().min(0)
});

export const analyticsRecentActivityItemSchema = z.object({
  id: z.number().int().positive(),
  action: z.string().nullable(),
  timestamp: z.string().nullable(),
  actorName: z.string().nullable(),
  actorUsername: z.string().nullable(),
  ordinanceId: z.number().int().positive().nullable(),
  ordinanceNumber: z.string().nullable()
});

export const analyticsDashboardResponseSchema = z.object({
  range: analyticsRangeSchema,
  kpis: analyticsKpisSchema,
  byStatus: z.array(analyticsBreakdownItemSchema),
  byDocumentType: z.array(analyticsBreakdownItemSchema),
  visitorTrend: z.array(analyticsTrafficPointSchema),
  topDownloadedOrdinances: z.array(analyticsTopOrdinanceSchema),
  recentActivity: z.array(analyticsRecentActivityItemSchema)
});

export const analyticsOverviewSchema = analyticsDashboardResponseSchema;

export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;
export type AnalyticsDashboardQuery = z.infer<typeof analyticsDashboardQuerySchema>;
export type AnalyticsDashboardQueryInput = z.input<typeof analyticsDashboardQuerySchema>;
export type AnalyticsKpis = z.infer<typeof analyticsKpisSchema>;
export type AnalyticsBreakdownItem = z.infer<typeof analyticsBreakdownItemSchema>;
export type AnalyticsTrafficPoint = z.infer<typeof analyticsTrafficPointSchema>;
export type AnalyticsTopOrdinance = z.infer<typeof analyticsTopOrdinanceSchema>;
export type AnalyticsRecentActivityItem = z.infer<typeof analyticsRecentActivityItemSchema>;
export type AnalyticsDashboardResponse = z.infer<typeof analyticsDashboardResponseSchema>;
export type AnalyticsOverview = AnalyticsDashboardResponse;
