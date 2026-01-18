// src/modules/auth/auth.tokens.ts
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import type { JwtAccessPayload, JwtRefreshPayload } from "./auth.types";

export function signAccessToken(userId: string, tokenVersion: number) {
  const payload: JwtAccessPayload = { sub: userId, tokenVersion, type: "access" };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.ACCESS_TTL_SECONDS });
}

export function signRefreshToken(userId: string, tokenVersion: number) {
  const payload: JwtRefreshPayload = { sub: userId, tokenVersion, type: "refresh" };
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.REFRESH_TTL_SECONDS });
}

export function verifyJwt<T>(token: string): T {
  return jwt.verify(token, env.JWT_SECRET) as T;
}
