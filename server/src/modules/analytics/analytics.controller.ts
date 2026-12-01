import type { Request, Response } from "express";
import { HTTP_STATUS, type AnalyticsDashboardQuery } from "@repo/shared";
import { getValidatedQuery } from "../../core/middleware/validate.js";
import type { AnalyticsService } from "./analytics.service.js";

export function createAnalyticsController(service: AnalyticsService) {
  return {
    async getDashboard(_req: Request, res: Response): Promise<void> {
      const query = getValidatedQuery<AnalyticsDashboardQuery>(res);
      const data = await service.getDashboard(query.range);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data
      });
    }
  };
}
