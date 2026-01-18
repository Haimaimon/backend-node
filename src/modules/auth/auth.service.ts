// src/modules/auth/auth.service.ts
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../../infrastructure/db/prisma";
import { HttpError } from "../../shared/errors/http-error";

export function toSafeUser(u: any): any {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    totalCredits: u.totalCredits,
    creditsUsed: u.creditsUsed,
    isVerified: u.profile?.isVerified ?? false,
  };
}

export async function findUserByUsernameOrEmail(usernameOrEmail: string) {
  const isEmail = usernameOrEmail.includes("@");
  if (isEmail) {
    return prisma.user.findUnique({
      where: { email: usernameOrEmail.toLowerCase() },
      include: { profile: true },
    });
  }
  return prisma.user.findUnique({
    where: { username: usernameOrEmail },
    include: { profile: true },
  });
}

export async function createUser(params: { username: string; email: string; password: string }) {
  const email = params.email.toLowerCase();

  const existsEmail = await prisma.user.findUnique({ where: { email } });
  if (existsEmail) throw new HttpError(400, "Email already exists");

  const existsUsername = await prisma.user.findUnique({ where: { username: params.username } });
  if (existsUsername) throw new HttpError(400, "Username already exists");

  const passwordHash = await bcrypt.hash(params.password, 12);

  const verificationToken = crypto.randomUUID();

  const user = await prisma.user.create({
    data: {
      username: params.username,
      email,
      passwordHash,
      creditRefreshDate: new Date(),
      profile: {
        create: {
          isVerified: false,
          verificationToken,
          verificationTokenCreatedAt: new Date(),
        },
      },
    },
    include: { profile: true },
  });

  return { user, verificationToken };
}

export async function assertPassword(user: any, password: string) {
  if (!user.passwordHash) throw new HttpError(401, "Invalid credentials");
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new HttpError(401, "Invalid credentials");
}

export async function ensureVerified(user: any) {
  if (!user.profile?.isVerified) {
    throw new HttpError(403, "Email verification required");
  }
}

export async function rotateVerificationToken(userId: string) {
  const newToken = crypto.randomUUID();
  const profile = await prisma.userProfile.upsert({
    where: { userId },
    update: { verificationToken: newToken, verificationTokenCreatedAt: new Date() },
    create: { userId, isVerified: false, verificationToken: newToken, verificationTokenCreatedAt: new Date() },
  });
  return profile.verificationToken!;
}

export async function verifyEmailByCustomToken(userId: string, token: string) {
    const profile = await prisma.userProfile.findUnique({ where: { userId } });
    if (!profile) throw new HttpError(404, "User profile not found");
  
    // already verified -> behave like success (Django-ish)
    if (profile.isVerified) {
      const user = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
      return user!;
    }
  
    if (!profile.verificationToken || profile.verificationToken !== token) {
      throw new HttpError(400, "Invalid or expired token");
    }
  
    // 24h expiry
    if (profile.verificationTokenCreatedAt) {
      const ageMs = Date.now() - profile.verificationTokenCreatedAt.getTime();
      if (ageMs > 24 * 60 * 60 * 1000) {
        throw new HttpError(400, "Verification token has expired. Please request a new one.");
      }
    }
  
    await prisma.userProfile.update({
      where: { userId },
      data: {
        isVerified: true,
        verificationToken: null,
        verificationTokenCreatedAt: null,
      },
    });
  
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { profile: true } });
    return user!;
  }
  

export async function incrementTokenVersion(userId: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
}
