import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import { corsMiddleware } from "./config/cors";
import { mountSwagger } from "./config/swagger";

import { requestIdMiddleware } from "./shared/middlewares/request-id.middleware";
import { loggerMiddleware } from "./shared/middlewares/logger.middleware";
import { jwtMiddleware } from "./shared/auth/jwt.middleware";

import { rateLimitMiddleware } from "./shared/middlewares/rate-limit.middleware";
import { buildRoutes } from "./routes";

import { errorHandler } from "./shared/errors/error-handler";

import { validatedInitMiddleware } from "./shared/middlewares/validated-init.middleware";

export function buildApp() {
  const app = express();

  // Security headers
  app.use(helmet());

  // Request id + logging
  app.use(requestIdMiddleware);
  app.use(loggerMiddleware);

  // Rate limit (before routes)
  app.use(rateLimitMiddleware);

  // CORS + cookies
  app.use(corsMiddleware);
  app.use(cookieParser()); // must be BEFORE jwtMiddleware

  // Body parsers
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  // Auth (non-blocking, like Django CookieJWTAuthentication)
  // Attaches req.user if access cookie exists and valid
  app.use(jwtMiddleware);

  // Swagger UI (serves your existing schema.yml)
  mountSwagger(app);

  app.use(validatedInitMiddleware);

  // Routes
  app.use(buildRoutes());

  // Error handler LAST
  app.use(errorHandler);

  return app;
}
