import { Router } from "express";
import { authRouter } from "./modules/auth/auth.routes";
import { agentsRouter } from "./modules/agents/agents.routes";
import { whatsappRouter } from "./modules/whatsapp/whatsapp.routes";

export function buildRoutes() {
  const router = Router();

  // Health check
  router.get("/health", (_req, res) => res.json({ ok: true }));

  // Swagger-defined modules (mount exact base paths)
  router.use("/api/auth", authRouter);
  router.use("/api/agents", agentsRouter);

  router.use("/api/whatsapp", whatsappRouter);

  return router;
}
