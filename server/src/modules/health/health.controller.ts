import type { RequestHandler } from "express";
import { healthResponseSchema } from "@repo/shared";

export const getHealth: RequestHandler = (_req, res) => {
  const response = healthResponseSchema.parse({
    status: "ok",
    timestamp: new Date().toISOString()
  });

  res.status(200).json({
    success: true,
    data: response
  });
};
