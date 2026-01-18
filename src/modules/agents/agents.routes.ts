import { Router } from "express";

export const agentsRouter = Router();

// IMPORTANT: paths must match Swagger exactly.
// We'll implement GET/POST /api/agents/ next.
agentsRouter.all("*", (_req, res) => {
  res.status(501).json({ detail: "Not implemented yet" });
});
