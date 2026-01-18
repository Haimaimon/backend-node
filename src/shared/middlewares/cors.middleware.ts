// src/middlewares/cors.middleware.ts
import cors from "cors";
import { env } from "../../config/env";

export const corsMiddleware = cors({
  origin: env.CLIENT_ORIGIN,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-csrftoken", "x-request-id"],
});
