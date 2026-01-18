import { Request, Response, NextFunction } from "express";
import { ApiError } from "../errors/ApiError";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) {
    // DRF-ish message
    return next(new ApiError(401, "Authentication required"));
  }
  next();
}
