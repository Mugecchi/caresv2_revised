import type { Request, Response } from "express";
import {
  HTTP_STATUS,
  type CreateSponsorBody,
  type SponsorIdParam,
  type SponsorsQuery,
  type ToggleSponsorStatusBody,
  type UpdateSponsorBody
} from "@repo/shared";
import {
  getValidatedBody,
  getValidatedParams,
  getValidatedQuery
} from "../../core/middleware/validate.js";
import type { SponsorsService } from "./sponsors.service.js";

export function createSponsorsController(service: SponsorsService) {
  return {
    async list(_req: Request, res: Response): Promise<void> {
      const query = getValidatedQuery<SponsorsQuery>(res);
      const { items, pagination } = await service.list(query);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: items,
        pagination
      });
    },

    async create(_req: Request, res: Response): Promise<void> {
      const body = getValidatedBody<CreateSponsorBody>(res);
      const created = await service.create(body);
      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: created,
        message: "Sponsor created successfully."
      });
    },

    async update(_req: Request, res: Response): Promise<void> {
      const { sponsorId } = getValidatedParams<SponsorIdParam>(res);
      const body = getValidatedBody<UpdateSponsorBody>(res);
      const updated = await service.update(sponsorId, body);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: updated,
        message: "Sponsor updated successfully."
      });
    },

    async toggleStatus(_req: Request, res: Response): Promise<void> {
      const { sponsorId } = getValidatedParams<SponsorIdParam>(res);
      const body = getValidatedBody<ToggleSponsorStatusBody>(res);
      const updated = await service.toggleStatus(sponsorId, body);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: updated,
        message: `Sponsor marked as ${updated.isActive ? "active" : "inactive"}.`
      });
    },

    async delete(_req: Request, res: Response): Promise<void> {
      const { sponsorId } = getValidatedParams<SponsorIdParam>(res);
      const result = await service.delete(sponsorId);
      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: result,
        message: "Sponsor deleted permanently."
      });
    }
  };
}
