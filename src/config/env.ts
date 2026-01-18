// src/config/env.ts
import "dotenv/config";

function must(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),

  CLIENT_ORIGIN: must("CLIENT_ORIGIN"),
  
  API_BASE_URL: process.env.API_BASE_URL ?? `http://localhost:${process.env.PORT ?? 3000}`,

  JWT_SECRET: must("JWT_SECRET"),
  JWT_ACCESS_COOKIE_NAME: process.env.JWT_ACCESS_COOKIE_NAME ?? "access",
  JWT_REFRESH_COOKIE_NAME: process.env.JWT_REFRESH_COOKIE_NAME ?? "refresh",

  // token lifetimes (match Django 7d)
  ACCESS_TTL_SECONDS: Number(process.env.ACCESS_TTL_SECONDS ?? 7 * 24 * 60 * 60),
  REFRESH_TTL_SECONDS: Number(process.env.REFRESH_TTL_SECONDS ?? 7 * 24 * 60 * 60),

  FRONTEND_URL: process.env.FRONTEND_URL ?? "http://localhost:5173",
  PASSWORD_RESET_PATH: process.env.PASSWORD_RESET_PATH ?? "/auth/reset-password",

  // EmailJS (optional)
  EMAILJS_SERVICE_ID: process.env.EMAILJS_SERVICE_ID,
  EMAILJS_TEMPLATE_ID: process.env.EMAILJS_TEMPLATE_ID,
  EMAILJS_PASSWORD_RESET_TEMPLATE_ID: process.env.EMAILJS_PASSWORD_RESET_TEMPLATE_ID,
  EMAILJS_PUBLIC_KEY: process.env.EMAILJS_PUBLIC_KEY,
  EMAILJS_PRIVATE_KEY: process.env.EMAILJS_PRIVATE_KEY,

  // OAuth (optional)
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,

  // Redis (optional)
  REDIS_URL: process.env.REDIS_URL,
};
