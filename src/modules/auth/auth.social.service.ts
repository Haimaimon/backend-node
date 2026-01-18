// src/modules/auth/auth.social.service.ts
import { prisma } from "../../infrastructure/db/prisma";
import { OAuthProviderFactory } from "./oauth/OAuthProviderFactory";
import type { OAuthUserProfile } from "./oauth/types";

/**
 * Authenticate user with Google OAuth
 */
export async function authenticateWithGoogle(args: { 
  id_token?: string; 
  access_token?: string; 
}): Promise<OAuthUserProfile> {
  const provider = OAuthProviderFactory.getProvider("google");
  
  // Prefer ID token, fallback to access token
  const token = args.id_token ?? args.access_token;
  if (!token) {
    throw new Error("Missing id_token or access_token");
  }

  // Use ID token verification if available
  if (args.id_token) {
    return await provider.verifyAndGetProfile(args.id_token);
  }
  
  // Otherwise use access token (requires GoogleOAuthProvider specific method)
  const googleProvider = provider as any;
  if (googleProvider.verifyAccessTokenAndGetProfile) {
    return await googleProvider.verifyAccessTokenAndGetProfile(token);
  }
  
  return await provider.verifyAndGetProfile(token);
}

/**
 * Authenticate user with GitHub OAuth
 */
export async function authenticateWithGithub(args: { 
  access_token?: string; 
  code?: string;
  redirect_uri?: string;
}): Promise<OAuthUserProfile> {
  const provider = OAuthProviderFactory.getProvider("github");
  const githubProvider = provider as any; // Cast to access GitHub-specific methods
  
  let accessToken = args.access_token;
  
  // Exchange code for access token if needed
  if (!accessToken && args.code && args.redirect_uri) {
    if (githubProvider.exchangeCodeForToken) {
      accessToken = await githubProvider.exchangeCodeForToken(args.code, args.redirect_uri);
    }
  }
  
  if (!accessToken) {
    throw new Error("Missing access_token or code");
  }
  
  return await provider.verifyAndGetProfile(accessToken);
}

export async function getOrCreateVerifiedUserFromSocial(args: {
  email: string;
  usernameBase: string;
  firstName?: string;
  lastName?: string;
}) {
  const email = args.email.toLowerCase();

  let user = await prisma.user.findUnique({ where: { email }, include: { profile: true } });
  if (user) {
    // ensure verified
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: { isVerified: true, verificationToken: null, verificationTokenCreatedAt: null },
      create: { userId: user.id, isVerified: true },
    });
    user = await prisma.user.findUnique({ where: { id: user.id }, include: { profile: true } });
    return user!;
  }

  // unique username
  let username = args.usernameBase;
  let counter = 1;
  while (await prisma.user.findUnique({ where: { username } })) {
    username = `${args.usernameBase}${counter++}`;
  }

  const created = await prisma.user.create({
    data: {
      username,
      email,
      firstName: args.firstName ?? "",
      lastName: args.lastName ?? "",
      creditRefreshDate: new Date(),
      profile: { create: { isVerified: true } },
    },
    include: { profile: true },
  });

  return created;
}
