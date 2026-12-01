import type { Request, Response } from "express";
import {
  HTTP_STATUS,
  isInlineDownload,
  type CreateDocumentationReportBody,
  type DownloadQuery,
  type IdParam,
  type OrdinanceIdParam,
  type UpdateDocumentationReportBody
} from "@repo/shared";
import { UnauthorizedError } from "../../core/errors/app-error.js";
import {
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery
} from "../../core/middleware/validate.js";
import { streamResolvedFile } from "../../core/utils/file-stream.js";
import type { DocumentationReportsService } from "./documentation-reports.service.js";

export function createDocumentationReportsController(
  service: DocumentationReportsService
) {
  return {
    async listByOrdinance(_req: Request, res: Response): Promise<void> {
      const { ordinanceId } = getValidatedParams<OrdinanceIdParam>(res);
      const items = await service.listByOrdinance(ordinanceId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: items
      });
    },

    async create(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { ordinanceId } = getValidatedParams<OrdinanceIdParam>(res);
      const body = getValidatedBody<CreateDocumentationReportBody>(res);
      const created = await service.create(req.authUser.id, ordinanceId, body, req.file);
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: created,
        message: "Documentation report uploaded successfully."
      });
    },

    async update(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const body = getValidatedBody<UpdateDocumentationReportBody>(res);
      const updated = await service.update(req.authUser.id, id, body, req.file);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: updated,
        message: "Documentation report updated successfully."
      });
    },

    async delete(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const deleted = await service.delete(req.authUser.id, id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: deleted,
        message: "Documentation report deleted."
      });
    },

    async download(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const query = getValidatedQuery<DownloadQuery>(res);
      const inline = isInlineDownload(query?.inline);
      const { file, downloadFileName } = await service.prepareDownload(id);
      streamResolvedFile(res, file, { inline, downloadFileName });
    }
  };
}
