// src/middlewares/csrf.middleware.ts
import type { Request, Response, NextFunction } from "express";
import crypto from "crypto";

export const CSRF_COOKIE_NAME = "csrftoken";
export const CSRF_HEADER_NAME = "x-csrftoken";

export function setCsrfCookie(res: Response, secure: boolean) {
  const token = crypto.randomBytes(24).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // must be readable by SPA to send header
    secure,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function csrfProtect(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.header(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: "CSRF verification failed" });
  }
  next();
}
