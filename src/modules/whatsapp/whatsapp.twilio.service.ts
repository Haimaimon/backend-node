import { Twilio } from "twilio";

function getTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!accountSid || !authToken) throw new Error("Twilio credentials not configured");
  return new Twilio(accountSid, authToken);
}

function withWhatsappPrefix(v: string) {
  return v.startsWith("whatsapp:") ? v : `whatsapp:${v}`;
}

export async function sendWhatsAppMessage(toPhone: string, fromPhone: string, body: string) {
  const client = getTwilioClient();
  const message = await client.messages.create({
    body,
    from: withWhatsappPrefix(fromPhone),
    to: withWhatsappPrefix(toPhone),
  });
  return message.sid;
}

export async function getMessageHistory(fromPhone: string, toPhone: string, limit = 10) {
  // כרגע לא חייבים, אבל נשאיר תשתית זהה לפייתון
  try {
    const client = getTwilioClient();
    const from = withWhatsappPrefix(fromPhone);
    const to = withWhatsappPrefix(toPhone);

    const outbound = await client.messages.list({ from: to, to: from, limit });
    const inbound = await client.messages.list({ from, to, limit });

    const all = [
      ...outbound.map((m) => ({ role: "assistant" as const, content: m.body ?? "", dateSent: m.dateSent ?? new Date(0) })),
      ...inbound.map((m) => ({ role: "user" as const, content: m.body ?? "", dateSent: m.dateSent ?? new Date(0) })),
    ];

    all.sort((a, b) => a.dateSent.getTime() - b.dateSent.getTime());
    return all.map(({ role, content }) => ({ role, content }));
  } catch {
    return [];
  }
}
