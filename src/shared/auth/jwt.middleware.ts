// shared/auth/jwt.middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { jwtConfig } from "../../config/jwt";
import type { AuthUser } from "../types/express"; // תעדכן נתיב לפי איפה AuthUser אצלך

function isJwtPayload(v: unknown): v is JwtPayload {
  return typeof v === "object" && v !== null;
}

export function jwtMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.slice("Bearer ".length).trim();
  }

  if (!token) token = req.cookies?.[jwtConfig.accessCookieName];

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.secret);

    // jwt.verify יכול להחזיר string (במקרים של "subject string") → נחסום
    if (!isJwtPayload(decoded)) {
      req.user = null;
      return next();
    }

    // ✅ ממירים למה שהאפליקציה רוצה לראות כ-AuthUser
    // תתאים את השדות לפי מה שאתה מכניס לטוקן בפועל (sub/userId/username/email וכו')
    const userId = typeof decoded.sub === "string" ? decoded.sub : undefined;

    if (!userId) {
      req.user = null;
      return next();
    }

    const user: AuthUser = {
      id: userId,
      email: typeof decoded.email === "string" ? decoded.email : "",
      username: typeof decoded.username === "string" ? decoded.username : "",
      // אם יש role/isAdmin וכו' תוסיף גם
    };

    req.user = user;
  } catch {
    req.user = null;
  }

  next();
}
