import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { BadRequestError } from "../errors/app-error.js";

export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const validated: { body?: unknown; query?: unknown; params?: unknown } = {
      ...(res.locals.validated ?? {})
    };

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        const flat = result.error.flatten().fieldErrors as Record<string, string[]>;
        next(new BadRequestError("Invalid route parameters.", flat));
        return;
      }
      validated.params = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        const flat = result.error.flatten().fieldErrors as Record<string, string[]>;
        next(new BadRequestError("Invalid query parameters.", flat));
        return;
      }
      validated.query = result.data;
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        const flat = result.error.flatten().fieldErrors as Record<string, string[]>;
        const formErrors = result.error.flatten().formErrors;
        const errors: Record<string, string[]> = { ...flat };
        if (formErrors.length > 0) {
          errors._form = formErrors;
        }
        next(new BadRequestError("Validation failed.", errors));
        return;
      }
      validated.body = result.data;
    }

    res.locals.validated = validated;
    next();
  };
}

export function getValidatedBody<T>(res: Response): T {
  return res.locals.validated?.body as T;
}

export function getValidatedQuery<T>(res: Response): T {
  return res.locals.validated?.query as T;
}

export function getValidatedParams<T>(res: Response): T {
  return res.locals.validated?.params as T;
}
