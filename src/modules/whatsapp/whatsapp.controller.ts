import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler";
import type { TypedRequest } from "../../shared/types/express.d";
import { WhatsAppService } from "./whatsapp.service";
import { WhatsAppRepo } from "./whatsapp.repo";
import type { SendOtpSchema, VerifyOtpSchema, WebhookSchema } from "./whatsapp.schemas";
import { z } from "zod";

// Export types for schemas
type SendOtpBody = z.infer<typeof SendOtpSchema>;
type VerifyOtpBody = z.infer<typeof VerifyOtpSchema>;
type WebhookBody = z.infer<typeof WebhookSchema>;

export const sendOtp = asyncHandler(async (req, res: Response) => {
  const typedReq = req as TypedRequest<SendOtpBody>;
  const userId = (req as any).user.id as string;
  const { phone_number } = typedReq.validated.body;
  const out = await WhatsAppService.sendOtp(userId, phone_number);
  res.status(200).json(out);
});

export const verifyOtp = asyncHandler(async (req, res: Response) => {
  const typedReq = req as TypedRequest<VerifyOtpBody>;
  const userId = (req as any).user.id as string;
  const { phone_number, otp } = typedReq.validated.body;
  const out = await WhatsAppService.verifyOtp(userId, phone_number, otp);
  res.status(200).json(out);
});

export const listConnections = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id as string;
  const out = await WhatsAppService.listConnections(userId);
  res.status(200).json(out);
});

export const deleteConnection = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id as string;
  const connectionId = Number(req.params.connection_id);
  const out = await WhatsAppService.deleteConnection(userId, connectionId);
  res.status(200).json(out);
});

export const webhook = asyncHandler(async (req, res: Response) => {
  const typedReq = req as TypedRequest<WebhookBody>;
  const { From, To, Body } = typedReq.validated.body;

  // 1:1 python: find by BOTH user_phone AND twilio_phone, verified
  const connection = await WhatsAppRepo.findVerifiedConnectionByBoth(From, To);
  if (!connection) return res.status(200).send("");

  // No agent yet -> ignore like python (no agent configured)
  return res.status(200).send("");
});

export const connectAgent = asyncHandler(async (_req: Request, res: Response) => {
  // Keep endpoint for client compatibility, but disabled until new Agents API is integrated
  res.status(501).json({
    error: "Not implemented",
    message: "connect-agent is temporarily disabled until the new Agents API is integrated",
  });
});
