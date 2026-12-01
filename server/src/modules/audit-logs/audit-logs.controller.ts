import type { Request, Response } from "express";
import {
  HTTP_STATUS,
  type AuditLogsExportQuery,
  type AuditLogsQuery,
  type IdParam
} from "@repo/shared";
import { UnauthorizedError } from "../../core/errors/app-error.js";
import {
  getValidatedParams,
  getValidatedQuery
} from "../../core/middleware/validate.js";
import type { AuditLogsService } from "./audit-logs.service.js";

export function createAuditLogsController(service: AuditLogsService) {
  return {
    async list(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const query = getValidatedQuery<AuditLogsQuery>(res);
      const { items, pagination } = await service.list(query, req.authUser.role);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: items,
        pagination
      });
    },

    async exportCsv(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const query = getValidatedQuery<AuditLogsExportQuery>(res);
      const csv = await service.exportCsv(query, req.authUser.role);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="cares-audit-logs.csv"'
      );
      res.status(HTTP_STATUS.OK).send(csv);
    },

    async archive(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const result = await service.archive(id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: "Audit log archived."
      });
    },

    async restore(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const result = await service.restore(id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: "Audit log restored."
      });
    }
  };
}
