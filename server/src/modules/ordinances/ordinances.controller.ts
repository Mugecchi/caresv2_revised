import type { Request, Response } from "express";
import {
  HTTP_STATUS,
  isInlineDownload,
  type BackofficeOrdinancesQuery,
  type CreateOrdinanceBody,
  type DownloadQuery,
  type IdParam,
  type UpdateOrdinanceBody
} from "@repo/shared";
import { UnauthorizedError } from "../../core/errors/app-error.js";
import {
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery
} from "../../core/middleware/validate.js";
import { streamResolvedFile } from "../../core/utils/file-stream.js";
import type { OrdinancesService } from "./ordinances.service.js";

export function createOrdinancesController(service: OrdinancesService) {
  return {
    async list(_req: Request, res: Response): Promise<void> {
      const query = getValidatedQuery<BackofficeOrdinancesQuery>(res);
      const { items, pagination } = await service.list(query);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: items,
        pagination
      });
    },

    async getById(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const detail = await service.getById(id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: detail
      });
    },

    async streamFile(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const query = getValidatedQuery<DownloadQuery>(res);
      const inline = isInlineDownload(query?.inline);
      const { file, downloadFileName } = await service.prepareFileStream(id);
      streamResolvedFile(res, file, { inline, downloadFileName });
    },

    async create(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const body = getValidatedBody<CreateOrdinanceBody>(res);
      const created = await service.create(req.authUser.id, body, req.file);
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: created,
        message: "Ordinance created successfully."
      });
    },

    async update(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const body = getValidatedBody<UpdateOrdinanceBody>(res);
      const updated = await service.update(req.authUser.id, id, body, req.file);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: updated,
        message: "Ordinance updated successfully."
      });
    },

    async softDelete(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const result = await service.softDelete(req.authUser.id, id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: "Ordinance moved to Trash."
      });
    },

    async restore(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const result = await service.restore(req.authUser.id, id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: "Ordinance restored successfully."
      });
    }
  };
}
