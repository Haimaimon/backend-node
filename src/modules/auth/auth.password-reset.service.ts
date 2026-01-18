// src/modules/auth/auth.password-reset.service.ts
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../../infrastructure/db/prisma";
import { env } from "../../config/env";
import { sendEmailJs } from "./auth.email.service";
import { decodeUidB64 } from "./auth.email-verify.service";
import { HttpError } from "../../shared/errors/http-error";

function sha256(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export async function createPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    // return generic success (no enumeration)
    return;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  const uid = Buffer.from(user.id, "utf8").toString("base64url");
  const resetLink = `${env.FRONTEND_URL.replace(/\/$/, "")}${env.PASSWORD_RESET_PATH}?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(rawToken)}`;

  if (env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID) {
    await sendEmailJs(env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID, {
      to_email: user.email,
      email: user.email,
      username: user.username,
      link: resetLink,
      expires_in: "1 hour",
    });
  } else {
    console.log("📧 Password reset:", { to: user.email, resetLink });
  }
}

export async function confirmPasswordReset(uid: string, token: string, newPassword: string) {
  const userId = decodeUidB64(uid);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(400, "Invalid or expired link.");

  const tokenHash = sha256(token);

  const rec = await prisma.passwordResetToken.findFirst({
    where: {
      userId,
      tokenHash,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!rec) throw new HttpError(400, "Invalid or expired link.");

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
  ]);
}
