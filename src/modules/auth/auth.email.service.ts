// src/modules/auth/auth.email.service.ts
import { env } from "../../config/env";

type EmailJsPayload = {
  service_id: string;
  template_id: string;
  user_id: string;
  template_params: Record<string, any>;
  accessToken?: string;
};

export async function sendEmailJs(templateId: string, params: Record<string, any>) {
  if (!env.EMAILJS_SERVICE_ID || !env.EMAILJS_PUBLIC_KEY || !env.EMAILJS_PRIVATE_KEY) {
    // dev fallback: just log
    console.log("📧 EmailJS not configured. Email payload:", { templateId, params });
    return;
  }

  const payload: EmailJsPayload = {
    service_id: env.EMAILJS_SERVICE_ID,
    template_id: templateId,
    user_id: env.EMAILJS_PUBLIC_KEY,
    template_params: params,
    accessToken: env.EMAILJS_PRIVATE_KEY,
  };

  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`EmailJS error: ${res.status} ${text.slice(0, 200)}`);
  }
}
