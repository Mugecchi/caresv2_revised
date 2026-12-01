import type { Request, Response } from "express";
import { HTTP_STATUS, type HealthResponse } from "@repo/shared";
import { checkDatabaseHealth, type DbClient } from "../../core/database/index.js";

export function createHealthController(db: DbClient) {
  return {
    async check(_req: Request, res: Response): Promise<void> {
      const dbOk = await checkDatabaseHealth(db);
      const payload: HealthResponse = {
        status: dbOk ? "ok" : "error",
        database: dbOk ? "connected" : "disconnected",
        timestamp: new Date().toISOString()
      };

      if (!dbOk) {
        res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
          success: false,
          message: "Database connectivity check failed.",
          data: payload
        });
        return;
      }

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: payload
      });
    }
  };
}
