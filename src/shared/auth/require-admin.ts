import { Request, Response, NextFunction } from "express";
import { ApiError } from "../errors/ApiError";

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  // adjust based on your real payload fields
  const isAdmin = Boolean((req.user as any)?.is_admin);
  if (!isAdmin) {
    return next(new ApiError(403, "You do not have permission to perform this action."));
  }
  next();
}
