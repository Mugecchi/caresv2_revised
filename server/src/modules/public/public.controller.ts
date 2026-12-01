import type { Request, Response } from "express";
import {
  HTTP_STATUS,
  isInlineDownload,
  type DownloadQuery,
  type IdParam,
  type PublicOrdinancesQuery
} from "@repo/shared";
import {
  getValidatedParams,
  getValidatedQuery
} from "../../core/middleware/validate.js";
import { streamResolvedFile } from "../../core/utils/file-stream.js";
import type { PublicPortalService } from "./public.service.js";

export function createPublicController(service: PublicPortalService) {
  return {
    async listOrdinances(_req: Request, res: Response): Promise<void> {
      const query = getValidatedQuery<PublicOrdinancesQuery>(res);
      const { items, pagination } = await service.listActiveOrdinances(query);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: items,
        pagination
      });
    },

    async getFacets(_req: Request, res: Response): Promise<void> {
      const facets = await service.getActiveFacets();
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: facets
      });
    },

    async getOrdinanceDetail(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const detail = await service.getActiveOrdinanceDetail(id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: detail
      });
    },

    async downloadOrdinance(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const query = getValidatedQuery<DownloadQuery>(res);
      const inline = isInlineDownload(query?.inline);
      const { file, downloadFileName } = await service.prepareOrdinanceDownload(id, inline);
      streamResolvedFile(res, file, { inline, downloadFileName });
    },

    async downloadReport(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const query = getValidatedQuery<DownloadQuery>(res);
      const inline = isInlineDownload(query?.inline);
      const { file, downloadFileName } = await service.prepareReportDownload(id);
      streamResolvedFile(res, file, { inline, downloadFileName });
    },

    async recordVisit(req: Request, res: Response): Promise<void> {
      const result = await service.recordVisit(req.ip, req.get("user-agent"));
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result
      });
    }
  };
}
