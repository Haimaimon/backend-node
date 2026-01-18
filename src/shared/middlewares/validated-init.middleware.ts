import type { Request, Response, NextFunction } from "express";

export function validatedInitMiddleware(req: Request, _res: Response, next: NextFunction) {
  req.validated = req.validated ?? {};
  next();
}
