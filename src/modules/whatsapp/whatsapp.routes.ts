import { Router } from "express";
import { validate } from "../../shared/validation/validate";
import { requireAuth } from "../../shared/auth/require-auth";
import { 
  sendOtp, 
  verifyOtp, 
  listConnections, 
  deleteConnection, 
  webhook, 
  connectAgent 
} from "./whatsapp.controller";
import { SendOtpSchema, VerifyOtpSchema, WebhookSchema, ConnectAgentSchema } from "./whatsapp.schemas";

export const whatsappRouter = Router();

whatsappRouter.post("/send-otp/", requireAuth, validate({ body: SendOtpSchema }), sendOtp);
whatsappRouter.post("/verify-otp/", requireAuth, validate({ body: VerifyOtpSchema }), verifyOtp);

whatsappRouter.get("/connections/", requireAuth, listConnections);
whatsappRouter.delete("/connections/:connection_id/", requireAuth, deleteConnection);

// Twilio webhook - no auth
whatsappRouter.post("/webhook/", validate({ body: WebhookSchema }), webhook);

// keep but disabled for now
whatsappRouter.post("/connect-agent/", requireAuth, validate({ body: ConnectAgentSchema }), connectAgent);
