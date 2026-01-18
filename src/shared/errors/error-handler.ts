import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { ApiError } from "./ApiError";
import { HttpError } from "./http-error";

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  // Zod validation error => 400
  if (err instanceof ZodError) {
    return res.status(400).json({
      detail: "Invalid input.",
      errors: err.errors,
      request_id: req.requestId
    });
  }
  
  // HttpError (most common)
  if (err instanceof HttpError) {
    const response: any = {
      detail: err.message,
      request_id: req.requestId
    };
    if (err.details) {
      response.details = err.details;
    }
    return res.status(err.status).json(response);
  }
  
  // Custom ApiError
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      detail: err.detail,
      extra: err.extra,
      request_id: req.requestId
    });
  }

  // Unknown error
  // eslint-disable-next-line no-console
  console.error(err);

  return res.status(500).json({
    detail: "Internal server error",
    request_id: req.requestId
  });
}
