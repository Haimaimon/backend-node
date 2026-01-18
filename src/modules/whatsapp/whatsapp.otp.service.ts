import crypto from "crypto";
import { getRedis } from "../../infrastructure/redis";

const OTP_EXPIRY_SECONDS = 300; // 5 minutes
const OTP_RATE_LIMIT_SECONDS = 60;
const MAX_ATTEMPTS = 3;

export const OTP_CONFIG = { OTP_EXPIRY_SECONDS, OTP_RATE_LIMIT_SECONDS, MAX_ATTEMPTS };

function otpKey(phone: string) {
  return `whatsapp_otp:${phone}`;
}
function cooldownKey(phone: string) {
  return `whatsapp_otp_cooldown:${phone}`;
}

export function generateOtp(): string {
  const bytes = crypto.randomBytes(4);
  const num = bytes.readUInt32BE(0) % 1_000_000;
  return num.toString().padStart(6, "0");
}

export async function ensureNotRateLimited(phone: string) {
  const redis = await getRedis();
  if (!redis) {
    // If Redis is not available, skip rate limiting (graceful degradation)
    console.warn("Redis not available - skipping rate limit check");
    return;
  }
  
  const exists = await redis.get(cooldownKey(phone));
  if (exists) {
    const err: any = new Error("RATE_LIMITED");
    err.retry_after = OTP_RATE_LIMIT_SECONDS;
    throw err;
  }
}

export async function setOtp(phone: string, userId: string, otp: string) {
  const redis = await getRedis();
  if (!redis) {
    console.warn("Redis not available - OTP will not be cached");
    return;
  }
  
  await redis.setEx(otpKey(phone), OTP_EXPIRY_SECONDS, JSON.stringify({ otp, userId, attempts: 0 }));
  await redis.setEx(cooldownKey(phone), OTP_RATE_LIMIT_SECONDS, "1");
}

export async function getOtp(phone: string): Promise<{ otp: string; userId: string; attempts: number } | null> {
  const redis = await getRedis();
  if (!redis) {
    console.warn("Redis not available - cannot retrieve OTP");
    return null;
  }
  
  const raw = await redis.get(otpKey(phone));
  if (!raw) return null;
  return JSON.parse(raw);
}

export async function bumpAttempts(phone: string, data: { otp: string; userId: string; attempts: number }) {
  const redis = await getRedis();
  if (!redis) {
    console.warn("Redis not available - cannot bump attempts");
    return data;
  }
  
  const next = { ...data, attempts: data.attempts + 1 };
  await redis.setEx(otpKey(phone), OTP_EXPIRY_SECONDS, JSON.stringify(next));
  return next;
}

export async function clearOtp(phone: string) {
  const redis = await getRedis();
  if (!redis) {
    console.warn("Redis not available - cannot clear OTP");
    return;
  }
  
  await redis.del(otpKey(phone));
}
