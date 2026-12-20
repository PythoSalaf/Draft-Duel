import type { Request, Response, NextFunction } from "express";
import { z, type ZodTypeAny } from "zod";

export function validate(
  schemas: Partial<{ body: ZodTypeAny; query: ZodTypeAny; params: ZodTypeAny }>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) req.query = schemas.query.parse(req.query) as any;
      if (schemas.params) req.params = schemas.params.parse(req.params) as any;
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: "validation_error", details: err.errors });
      }
      next(err);
    }
  };
}