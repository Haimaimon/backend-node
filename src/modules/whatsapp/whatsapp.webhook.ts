import { WhatsAppRepo } from "./whatsapp.repo";

/**
 * כרגע: מזהה חיבור מאומת לפי phone_number + twilio_phone.
 * אם אין חיבור → מחזיר null (מתעלמים כמו בפייתון).
 * אם יש חיבור → כרגע לא מפעילים Agent (נוסיף בעתיד).
 */
export async function handleIncomingWebhook(userPhone: string, twilioPhone: string, body: string) {
  const connection = await WhatsAppRepo.findVerifiedConnectionByBoth(userPhone, twilioPhone);
  if (!connection) return { action: "ignore" as const };

  // עתידי: load history + agent call
  return { action: "ack" as const };
}
