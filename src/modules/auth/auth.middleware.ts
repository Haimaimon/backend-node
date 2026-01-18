// src/modules/auth/auth.middleware.ts
import type { Request, Response, NextFunction } from "express";
import { env } from "../../config/env";
import { verifyJwt } from "./auth.tokens";
import type { JwtAccessPayload } from "./auth.types";
import { prisma } from "../../infrastructure/db/prisma";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[env.JWT_ACCESS_COOKIE_NAME];
    if (!token) return res.status(401).json({ error: "Authentication required" });

    const payload = verifyJwt<JwtAccessPayload>(token);
    if (payload.type !== "access") return res.status(401).json({ error: "Invalid token" });

    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { profile: true } });
    if (!user) return res.status(401).json({ error: "Authentication required" });

    // tokenVersion check (access tokens are short-lived, but we keep parity)
    if (user.tokenVersion !== payload.tokenVersion) return res.status(401).json({ error: "Authentication required" });

    (req as any).user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Authentication required" });
  }
}
