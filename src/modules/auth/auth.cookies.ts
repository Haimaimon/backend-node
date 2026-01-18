// src/modules/auth/auth.cookies.ts
import type { Response } from "express";
import { env } from "../../config/env";

export function setAuthCookies(res: Response, access: string, refresh: string) {
  const secure = env.NODE_ENV === "production";
  res.cookie(env.JWT_ACCESS_COOKIE_NAME, access, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: env.ACCESS_TTL_SECONDS * 1000,
    path: "/",
  });
  res.cookie(env.JWT_REFRESH_COOKIE_NAME, refresh, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: env.REFRESH_TTL_SECONDS * 1000,
    path: "/",
  });
}

export function clearAuthCookies(res: Response) {
  res.clearCookie(env.JWT_ACCESS_COOKIE_NAME, { path: "/" });
  res.clearCookie(env.JWT_REFRESH_COOKIE_NAME, { path: "/" });
}
