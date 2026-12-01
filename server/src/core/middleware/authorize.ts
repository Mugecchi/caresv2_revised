import type { NextFunction, Request, Response } from "express";
import { normalizeUserRole, type CanonicalRole } from "@repo/shared";
import type { DbClient } from "../database/index.js";
import { ForbiddenError, UnauthorizedError } from "../errors/app-error.js";

export function requireRole(...allowedRoles: CanonicalRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(new UnauthorizedError("Authentication required."));
      return;
    }

    if (!allowedRoles.includes(req.authUser.role)) {
      next(new ForbiddenError("You do not have permission to perform this action."));
      return;
    }

    next();
  };
}

/**
 * Re-verifies the user exists in the database and still holds one of `allowedRoles`
 * after production role normalization (`USER_ROLES.md` §4.2).
 */
export function requireFreshRole(db: DbClient, ...allowedRoles: CanonicalRole[]) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.authUser) {
        next(new UnauthorizedError("Authentication required."));
        return;
      }

      const record = await db.users.findUnique({
        where: { id: req.authUser.id },
        select: { id: true, username: true, role: true }
      });

      if (!record) {
        next(new UnauthorizedError("User account no longer exists."));
        return;
      }

      const canonicalRole = normalizeUserRole(record.role);
      if (!canonicalRole || !allowedRoles.includes(canonicalRole)) {
        next(new ForbiddenError("Your account no longer has permission for this action."));
        return;
      }

      req.authUser = {
        id: record.id,
        username: record.username,
        role: canonicalRole
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}
