import { ApiError } from "../../shared/errors/ApiError";
import { WhatsAppRepo } from "./whatsapp.repo";
import { OTP_CONFIG, ensureNotRateLimited, generateOtp, setOtp, getOtp, bumpAttempts, clearOtp } from "./whatsapp.otp.service";
import { sendWhatsAppMessage } from "./whatsapp.twilio.service";
import { MAX_CONNECTIONS_PER_USER } from "./whatsapp.schemas";

function getTwilioOtpNumber(): string {
  const list = (process.env.TWILIO_WHATSAPP_NUMBERS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (list.length) return list[0];
  const single = process.env.TWILIO_WHATSAPP_NUMBER?.trim();
  if (single) return single;

  throw new ApiError(503, "WhatsApp service not configured");
}

export const WhatsAppService = {
  async sendOtp(userId: string, phoneNumber: string) {
    try {
      await ensureNotRateLimited(phoneNumber);
    } catch (e: any) {
      if (e?.message === "RATE_LIMITED") {
        throw new ApiError(429, "Please wait before requesting another OTP", { retry_after: e.retry_after });
      }
      throw e;
    }

    const otp = generateOtp();
    const fromPhone = getTwilioOtpNumber();

    try {
      await sendWhatsAppMessage(
        phoneNumber,
        fromPhone,
        `Your XGen11 verification code is: ${otp}\n\nThis code expires in 5 minutes.`
      );
    } catch {
      throw new ApiError(500, "Failed to send WhatsApp message. Please check the phone number.");
    }

    await setOtp(phoneNumber, userId, otp);

    return {
      message: "OTP sent successfully",
      phone_number: phoneNumber,
      expires_in: OTP_CONFIG.OTP_EXPIRY_SECONDS,
    };
  },

  async verifyOtp(userId: string, phoneNumber: string, submittedOtp: string) {
    const otpData = await getOtp(phoneNumber);
    if (!otpData) {
      throw new ApiError(400, "OTP expired or not found. Please request a new OTP.");
    }
    if (otpData.userId !== userId) {
      throw new ApiError(403, "Invalid OTP request");
    }
    if (otpData.attempts >= OTP_CONFIG.MAX_ATTEMPTS) {
      await clearOtp(phoneNumber);
      throw new ApiError(400, "Too many failed attempts. Please request a new OTP.");
    }

    if (submittedOtp !== otpData.otp) {
      const next = await bumpAttempts(phoneNumber, otpData);
      const remaining = OTP_CONFIG.MAX_ATTEMPTS - next.attempts;
      throw new ApiError(400, "Invalid OTP", { remaining_attempts: remaining });
    }

    await clearOtp(phoneNumber);

    const exists = await WhatsAppRepo.existsVerified(userId, phoneNumber);
    if (exists) {
      return { message: "Phone number already verified", phone_number: phoneNumber, is_verified: true };
    }

    const connection = await WhatsAppRepo.createVerifiedSlot(userId, phoneNumber);

    return {
      message: "Phone number verified successfully",
      phone_number: phoneNumber,
      connection_id: connection.id,
      is_verified: true,
      note: "You can now connect an agent using the connect-agent endpoint",
    };
  },

  async listConnections(userId: string) {
    const rows = await WhatsAppRepo.listByUser(userId);

    return {
    connections: rows.map((c: (typeof rows)[number]) => ({
        id: c.id,
        username: c.user.username,
        agent: c.agentId ?? null,
        agent_name: null, // future
        phone_number: c.phoneNumber,
        twilio_phone: c.twilioPhone,
        is_verified: c.isVerified,
        created_at: c.createdAt.toISOString(),
        updated_at: c.updatedAt.toISOString(),
      })),
      count: rows.length,
      max_connections: MAX_CONNECTIONS_PER_USER,
    };
  },

  async deleteConnection(userId: string, connectionId: number) {
    const owned = await WhatsAppRepo.findOwnedById(userId, connectionId);
    if (!owned) throw new ApiError(404, "Connection not found");

    await WhatsAppRepo.deleteById(connectionId);

    return {
      message: "WhatsApp connection deleted successfully",
      phone_number: owned.phoneNumber,
      twilio_phone: owned.twilioPhone,
    };
  },
};
