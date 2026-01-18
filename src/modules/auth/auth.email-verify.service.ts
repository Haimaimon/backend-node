// src/modules/auth/auth.email-verify.service.ts
import { env } from "../../config/env";
import { sendEmailJs } from "./auth.email.service";

export function buildUidB64(userId: string) {
  return Buffer.from(userId, "utf8").toString("base64url");
}

export function decodeUidB64(uid: string) {
  return Buffer.from(uid, "base64url").toString("utf8");
}

export function buildVerifyLinkBackend(uid: string, token: string) {
    // Node endpoint that mimics Django: GET /api/auth/email/verify/confirm?uid=...&token=...
   return `${env.API_BASE_URL.replace(/\/$/, "")}/api/auth/email/verify/confirm?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(token)}`;
}

export async function sendVerificationEmail(args: {
  toEmail: string;
  username: string;
  verifyUrl: string;
}) {
  const templateId = env.EMAILJS_TEMPLATE_ID;
  if (!templateId) {
    console.log("📧 Verification email:", args);
    return;
  }

  await sendEmailJs(templateId, {
    to_email: args.toEmail,
    email: args.toEmail,
    username: args.username,
    verify_url: args.verifyUrl,
    subject: "Verify your email",
  });
}
