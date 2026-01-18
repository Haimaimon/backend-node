import { z } from "zod";

export const MAX_CONNECTIONS_PER_USER = 3;

export function cleanPhoneNumber(raw: string): string {
  let v = raw.trim();
  if (v.startsWith("whatsapp:")) v = v.replace("whatsapp:", "");
  v = v.replace(/[\s-]/g, "");

  if (!v.startsWith("+")) {
    throw new Error("Phone number must start with country code (e.g., +1234567890)");
  }
  if (!/^\+\d+$/.test(v)) {
    throw new Error("Phone number must contain only digits after country code");
  }
  if (v.length < 10 || v.length > 20) {
    throw new Error("Phone number must be between 10 and 20 characters");
  }
  return v;
}

export const SendOtpSchema = z.object({
  phone_number: z.string().max(20).transform((v) => cleanPhoneNumber(v)),
});

export const VerifyOtpSchema = z.object({
  phone_number: z.string().max(20).transform((v) => cleanPhoneNumber(v)),
  otp: z.string().length(6).regex(/^\d{6}$/, "OTP must contain only digits"),
});

export const WebhookSchema = z.object({
  Body: z.string(),
  From: z.string(),
  To: z.string(),
  MessageSid: z.string().optional(),
  AccountSid: z.string().optional(),
  NumMedia: z.string().optional().default("0"),
  ProfileName: z.string().optional().default(""),
}).transform((data) => {
  const from = data.From.startsWith("whatsapp:") ? data.From.replace("whatsapp:", "") : data.From;
  const to = data.To.startsWith("whatsapp:") ? data.To.replace("whatsapp:", "") : data.To;
  return { ...data, From: from, To: to };
});

export const ConnectAgentSchema = z.object({
  phone_number: z.string().max(20).transform((v) => cleanPhoneNumber(v)),
  agent_id: z.string().uuid(),
});

// Export types
export type SendOtpSchema = z.infer<typeof SendOtpSchema>;
export type VerifyOtpSchema = z.infer<typeof VerifyOtpSchema>;
export type WebhookSchema = z.infer<typeof WebhookSchema>;
export type ConnectAgentSchema = z.infer<typeof ConnectAgentSchema>;