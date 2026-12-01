import type { Request, Response } from "express";
import {
  HTTP_STATUS,
  type AdminResetPasswordBody,
  type CreateUserBody,
  type IdParam,
  type UpdateUserBody,
  type UsersQuery
} from "@repo/shared";
import { UnauthorizedError } from "../../core/errors/app-error.js";
import {
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery
} from "../../core/middleware/validate.js";
import { streamResolvedFile } from "../../core/utils/file-stream.js";
import type { UsersService } from "./users.service.js";

export function createUsersController(service: UsersService) {
  return {
    async list(_req: Request, res: Response): Promise<void> {
      const query = getValidatedQuery<UsersQuery>(res);
      const { items, pagination } = await service.list(query);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: items,
        pagination
      });
    },

    async getById(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const user = await service.getById(id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: user
      });
    },

    async streamAvatar(_req: Request, res: Response): Promise<void> {
      const { id } = getValidatedParams<IdParam>(res);
      const file = await service.prepareAvatarStream(id);
      streamResolvedFile(res, file, { inline: true });
    },

    async create(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const body = getValidatedBody<CreateUserBody>(res);
      const created = await service.create(req.authUser.id, body, req.file);
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: created,
        message: "User account created successfully."
      });
    },

    async update(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const body = getValidatedBody<UpdateUserBody>(res);
      const updated = await service.update(req.authUser.id, id, body, req.file);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: updated,
        message: "User account updated successfully."
      });
    },

    async resetPassword(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const body = getValidatedBody<AdminResetPasswordBody>(res);
      await service.resetPassword(req.authUser.id, id, body);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: null,
        message: "User password reset successfully."
      });
    },

    async delete(req: Request, res: Response): Promise<void> {
      if (!req.authUser) throw new UnauthorizedError();
      const { id } = getValidatedParams<IdParam>(res);
      const result = await service.delete(req.authUser.id, id);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: "User account deleted successfully."
      });
    }
  };
}
