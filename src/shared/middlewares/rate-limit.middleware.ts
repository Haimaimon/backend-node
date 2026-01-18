import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors/http-error";

type Entry = { count: number; resetAt: number };

const WINDOW_MS = 60_000; // 1 minute
const MAX = 120; // requests per window
const store = new Map<string, Entry>();

function getClientKey(req: Request): string {
  // prefer x-forwarded-for if behind proxy, else remoteAddress
  const xf = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim();
  return xf || req.ip || req.socket.remoteAddress || "unknown";
}

export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const key = getClientKey(req);
  const now = Date.now();

  const entry = store.get(key);
  if (!entry || now >= entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    res.setHeader("X-RateLimit-Limit", String(MAX));
    res.setHeader("X-RateLimit-Remaining", String(MAX - 1));
    return next();
  }

  entry.count += 1;
  const remaining = Math.max(0, MAX - entry.count);

  res.setHeader("X-RateLimit-Limit", String(MAX));
  res.setHeader("X-RateLimit-Remaining", String(remaining));

  if (entry.count > MAX) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    res.setHeader("Retry-After", String(retryAfterSec));
    return next(new HttpError(429, "Too many requests. Please try again later."));
  }

  return next();
}
