// src/modules/auth/auth.social.controller.ts
import type { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/async-handler";
import { googleLoginSchema, githubLoginSchema } from "./auth.schemas";
import { authenticateWithGoogle, authenticateWithGithub, getOrCreateVerifiedUserFromSocial } from "./auth.social.service";
import { signAccessToken, signRefreshToken } from "./auth.tokens";
import { setAuthCookies } from "./auth.cookies";
import { toSafeUser } from "./auth.service";
import { env } from "../../config/env";

export const googleLogin = asyncHandler(async (req: Request, res: Response) => {
  const body = googleLoginSchema.parse(req.body);

  // Use the new modular Google OAuth provider
  const profile = await authenticateWithGoogle({ 
    id_token: body.id_token, 
    access_token: body.access_token 
  });

  const usernameBase = profile.email.split("@")[0];

  const user = await getOrCreateVerifiedUserFromSocial({
    email: profile.email,
    usernameBase,
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
  });

  const access = signAccessToken(user.id, user.tokenVersion);
  const refresh = signRefreshToken(user.id, user.tokenVersion);

  setAuthCookies(res, access, refresh);

  return res.status(200).json({
    user: toSafeUser(user),
  });
});

export const githubLogin = asyncHandler(async (req: Request, res: Response) => {
  const body = githubLoginSchema.parse(req.body);

  const redirectUri = `${env.FRONTEND_URL}/auth/callback/github`;

  // Use the new modular GitHub OAuth provider
  const profile = await authenticateWithGithub({
    access_token: body.access_token,
    code: body.code,
    redirect_uri: redirectUri,
  });

  const usernameBase = profile.email.split("@")[0];

  const user = await getOrCreateVerifiedUserFromSocial({
    email: profile.email,
    usernameBase,
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
  });

  const access = signAccessToken(user.id, user.tokenVersion);
  const refresh = signRefreshToken(user.id, user.tokenVersion);

  setAuthCookies(res, access, refresh);

  return res.status(200).json({
    user: toSafeUser(user),
  });
});
