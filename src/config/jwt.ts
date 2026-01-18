import { env } from "./env";

export const jwtConfig = {
  secret: env.JWT_SECRET,
  accessCookieName: env.JWT_ACCESS_COOKIE_NAME
} as const;
