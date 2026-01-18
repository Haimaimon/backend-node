// src/modules/auth/auth.schemas.ts
import { z } from "zod";

export const registerSchema = z.object({
  username: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  password_confirm: z.string().min(8),
}).refine((v) => v.password === v.password_confirm, {
  message: "Passwords do not match",
  path: ["password_confirm"],
});

export const loginSchema = z.object({
  username: z.string().optional(), // can be username OR email in this field like Django
  email: z.string().email().optional(),
  password: z.string().min(1),
}).refine((v) => !!v.password && (!!v.username || !!v.email), {
  message: "Provide either username or email and password",
});

export const resendVerifyPublicSchema = z.object({
  email: z.string().email(),
});

export const verifyEmailTokenSchema = z.object({
  userId: z.string().min(1), // base64 uid
  token: z.string().min(1),  // uuid
});

export const passwordResetRequestSchema = z.object({
  email: z.string().email(),
});

export const passwordResetConfirmSchema = z.object({
  uid: z.string().min(1),
  token: z.string().min(1),
  password: z.string().min(8),
  password_confirm: z.string().min(8),
}).refine((v) => v.password === v.password_confirm, {
  message: "Passwords do not match",
  path: ["password_confirm"],
});

export const googleLoginSchema = z.object({
  code: z.string().optional(),
  code_verifier: z.string().optional(),
  id_token: z.string().optional(),
  access_token: z.string().optional(),
}).refine((v) => !!(v.code || v.id_token || v.access_token), {
  message: "Missing code/id_token/access_token",
});

export const githubLoginSchema = z.object({
  code: z.string().optional(),
  access_token: z.string().optional(),
  code_verifier: z.string().optional(),
}).refine((v) => !!(v.code || v.access_token), {
  message: "Missing code/access_token",
});

export type RegisterSchema = z.infer<typeof registerSchema>;
export type LoginSchema = z.infer<typeof loginSchema>;
export type ResendVerifyPublicSchema = z.infer<typeof resendVerifyPublicSchema>;
export type VerifyEmailTokenSchema = z.infer<typeof verifyEmailTokenSchema>;
export type PasswordResetRequestSchema = z.infer<typeof passwordResetRequestSchema>;
export type PasswordResetConfirmSchema = z.infer<typeof passwordResetConfirmSchema>;
export type GoogleLoginSchema = z.infer<typeof googleLoginSchema>;
export type GithubLoginSchema = z.infer<typeof githubLoginSchema>;
