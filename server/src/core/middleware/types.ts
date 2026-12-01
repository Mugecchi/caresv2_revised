import type { NextFunction, Request, Response } from "express";
import type { CanonicalRole } from "@repo/shared";

export interface AuthenticatedActor {
  id: number;
  username: string;
  role: CanonicalRole;
}

export interface ValidatedPayloads {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      authUser?: AuthenticatedActor;
    }

    interface Locals {
      validated?: ValidatedPayloads;
    }
  }
}

export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void> | void;

export function asyncHandler(fn: AsyncRequestHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
