// src/modules/auth/auth.controller.ts
import type { Request, Response } from "express";
import type { TypedRequest } from "../../shared/types/express.d";
import { asyncHandler } from "../../shared/utils/async-handler";
import crypto from "crypto";
import { env } from "../../config/env";
import { prisma } from "../../infrastructure/db/prisma";
import { HttpError } from "../../shared/errors/http-error";
import {
  registerSchema,
  loginSchema,
  resendVerifyPublicSchema,
  verifyEmailTokenSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
} from "./auth.schemas";
import {
  createUser,
  findUserByUsernameOrEmail,
  assertPassword,
  ensureVerified,
  rotateVerificationToken,
  verifyEmailByCustomToken,
  incrementTokenVersion,
  toSafeUser,
} from "./auth.service";
import { signAccessToken, signRefreshToken, verifyJwt } from "./auth.tokens";
import type { JwtRefreshPayload } from "./auth.types";
import { setAuthCookies, clearAuthCookies } from "./auth.cookies";
import { buildUidB64, decodeUidB64, sendVerificationEmail } from "./auth.email-verify.service";
import { createPasswordReset, confirmPasswordReset } from "./auth.password-reset.service";
import { setCsrfCookie } from "../../shared/middlewares/csrf.middleware";
import type { RegisterSchema, LoginSchema, ResendVerifyPublicSchema, VerifyEmailTokenSchema, PasswordResetRequestSchema, PasswordResetConfirmSchema, GoogleLoginSchema, GithubLoginSchema } from "./auth.schemas";
function apiBaseUrl(req: Request) {
  return `${req.protocol}://${req.get("host")}`;
}

export const register = asyncHandler(async (req, res) => {
  const typedReq = req as TypedRequest<RegisterSchema>;
  const { user, verificationToken } = await createUser({
    username: typedReq.validated.body.username,
    email: typedReq.validated.body.email,
    password: typedReq.validated.body.password,
  });

  const uid = buildUidB64(user.id);
  const verifyUrl = `${apiBaseUrl(req)}/api/auth/email/verify/confirm?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(verificationToken)}`;

  await sendVerificationEmail({
    toEmail: user.email,
    username: user.username,
    verifyUrl,
  });

  return res.status(201).json({
    user: toSafeUser(user),
    detail: "Registration successful. Please check your email to verify your account.",
  });
});

export const login = asyncHandler(async (req, res) => {
  const typedReq = req as TypedRequest<LoginSchema>;
  const identifier = typedReq.validated.body.email ?? typedReq.validated.body.username!;
  const user = await findUserByUsernameOrEmail(identifier);

  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  await assertPassword(user, typedReq.validated.body.password);

  // if not verified => resend + 403 (like Django)
  if (!user.profile?.isVerified) {
    const newToken = await rotateVerificationToken(user.id);
    const uid = buildUidB64(user.id);
    const verifyUrl = `${apiBaseUrl(req)}/api/auth/email/verify/confirm?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(newToken)}`;
    await sendVerificationEmail({ toEmail: user.email, username: user.username, verifyUrl });

    return res.status(403).json({ detail: "Email verification required. Verification email sent." });
  }

  const access = signAccessToken(user.id, user.tokenVersion);
  const refresh = signRefreshToken(user.id, user.tokenVersion);
  setAuthCookies(res, access, refresh);

  return res.status(200).json({ user: toSafeUser(user) });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user) {
    await incrementTokenVersion(user.id);
  }
  clearAuthCookies(res);
  return res.status(200).json({ detail: "Successfully logged out" });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = (req as any).user;
  return res.status(200).json({ user: toSafeUser(user) });
});

export const csrf = asyncHandler(async (req: Request, res: Response) => {
    // prevent 304 + make sure Set-Cookie is sent every time
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
  
    const secure = env.NODE_ENV === "production";
    setCsrfCookie(res, secure);
  
    return res.status(200).json({ detail: "CSRF cookie set" });
  });
  
  

export const refreshAccessCookie = asyncHandler(async (req: Request, res: Response) => {
  const refreshCookie = req.cookies?.[env.JWT_REFRESH_COOKIE_NAME];
  if (!refreshCookie) return res.status(401).json({ error: "Missing refresh cookie" });

  try {
    const payload = verifyJwt<JwtRefreshPayload>(refreshCookie);
    if (payload.type !== "refresh") return res.status(401).json({ error: "Invalid refresh token" });

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return res.status(401).json({ error: "Invalid refresh token" });
    if (user.tokenVersion !== payload.tokenVersion) return res.status(401).json({ error: "Invalid refresh token" });

    const newAccess = signAccessToken(user.id, user.tokenVersion);

    const secure = env.NODE_ENV === "production";
    res.cookie(env.JWT_ACCESS_COOKIE_NAME, newAccess, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      maxAge: env.ACCESS_TTL_SECONDS * 1000,
      path: "/",
    });

    return res.status(200).json({ detail: "Access token refreshed" });
  } catch {
    return res.status(401).json({ error: "Invalid refresh token" });
  }
});

export const resendEmailVerification = asyncHandler(async (req: Request, res: Response) => {
  const user = (req as any).user;
  const newToken = await rotateVerificationToken(user.id);
  const uid = buildUidB64(user.id);
  const verifyUrl = `${apiBaseUrl(req)}/api/auth/email/verify/confirm?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(newToken)}`;
  await sendVerificationEmail({ toEmail: user.email, username: user.username, verifyUrl });
  return res.status(200).json({ detail: "Verification email sent." });
});

export const resendEmailVerificationPublic = asyncHandler(async (req: Request, res: Response) => {
  const body = resendVerifyPublicSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });

  // always return success (no enumeration)
  if (user) {
    const newToken = await rotateVerificationToken(user.id);
    const uid = buildUidB64(user.id);
    const verifyUrl = `${apiBaseUrl(req)}/api/auth/email/verify/confirm?uid=${encodeURIComponent(uid)}&token=${encodeURIComponent(newToken)}`;
    await sendVerificationEmail({ toEmail: user.email, username: user.username, verifyUrl });
  }

  return res.status(200).json({ detail: "If this email is registered, a verification link has been sent." });
});

// Django-style GET confirm that redirects to frontend with status
export const emailVerifyConfirm = asyncHandler(async (req: Request, res: Response) => {
  const uid = String(req.query.uid ?? "");
  const token = String(req.query.token ?? "");

  const verifyPageUrl = `${env.FRONTEND_URL.replace(/\/$/, "")}/auth/verify-email`;

  if (!uid || !token) {
    return res.redirect(`${verifyPageUrl}?status=error&message=Invalid verification link`);
  }

  try {
    const userId = decodeUidB64(uid);
    await verifyEmailByCustomToken(userId, token);
    return res.redirect(`${verifyPageUrl}?status=success`);
  } catch (e: any) {
    return res.redirect(`${verifyPageUrl}?status=error&message=${encodeURIComponent(e?.message ?? "Invalid verification link")}`);
  }
});

// POST verify (like your /verify/)
export const verifyEmailWithToken = asyncHandler(async (req: Request, res: Response) => {
  const body = verifyEmailTokenSchema.parse(req.body);
  const userId = decodeUidB64(body.userId);

  const user = await verifyEmailByCustomToken(userId, body.token);

  return res.status(200).json({
    detail: "Email verified successfully",
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      is_verified: true,
    },
  });
});

export const passwordResetRequest = asyncHandler(async (req: Request, res: Response) => {
  const body = passwordResetRequestSchema.parse(req.body);
  await createPasswordReset(body.email);
  return res.status(200).json({ detail: "If an account exists for that email, a reset link has been sent." });
});

export const passwordResetConfirm = asyncHandler(async (req: Request, res: Response) => {
  const body = passwordResetConfirmSchema.parse(req.body);
  await confirmPasswordReset(body.uid, body.token, body.password);
  return res.status(200).json({ detail: "Password has been reset successfully." });
});
