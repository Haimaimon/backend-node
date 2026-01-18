// src/modules/auth/oauth/GithubOAuthProvider.ts
import { HttpError } from "../../../shared/errors/http-error";
import type { IOAuthProvider, OAuthProviderConfig, OAuthUserProfile } from "./types";

/**
 * GitHub OAuth Provider
 * SOLID: Single Responsibility - handles only GitHub OAuth
 */
export class GithubOAuthProvider implements IOAuthProvider {
  public readonly name = "github";
  private clientId: string;
  private clientSecret?: string;

  constructor(config: OAuthProviderConfig) {
    if (!config.clientId) {
      throw new Error("GitHub OAuth: clientId is required");
    }
    
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
  }

  /**
   * For GitHub, the "token" is the access token
   */
  async verifyAndGetProfile(accessToken: string): Promise<OAuthUserProfile> {
    try {
      // Fetch user profile
      const userRes = await fetch("https://api.github.com/user", {
        headers: { 
          Authorization: `token ${accessToken}`,
          Accept: "application/vnd.github.v3+json"
        },
      });

      if (!userRes.ok) {
        const text = await userRes.text();
        throw new HttpError(400, "Failed to fetch user info from GitHub", text.slice(0, 200));
      }

      const user = await userRes.json();

      // Try to get email if not provided
      let email = user.email;
      
      if (!email) {
        const emailsRes = await fetch("https://api.github.com/user/emails", {
          headers: { 
            Authorization: `token ${accessToken}`,
            Accept: "application/vnd.github.v3+json"
          },
        });
        
        if (emailsRes.ok) {
          const emails = await emailsRes.json();
          const primary = emails?.find((e: any) => e.primary && e.verified) ?? emails?.[0];
          if (primary?.email) {
            email = primary.email;
          }
        }
      }

      if (!email) {
        throw new HttpError(400, "Unable to get email from GitHub account");
      }

      // Parse name
      const name = (user.name ?? "").split(" ");
      const firstName = name[0] ?? "";
      const lastName = name.slice(1).join(" ");

      return {
        email,
        emailVerified: true, // GitHub emails are verified
        firstName,
        lastName,
        fullName: user.name,
        picture: user.avatar_url,
      };
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new HttpError(400, `Failed to verify GitHub token: ${message}`);
    }
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string, redirectUri: string): Promise<string> {
    if (!this.clientSecret) {
      throw new HttpError(500, "GitHub OAuth: clientSecret is required for code exchange");
    }

    try {
      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { 
          Accept: "application/json", 
          "Content-Type": "application/x-www-form-urlencoded" 
        },
        body: new URLSearchParams({
          client_id: this.clientId,
          client_secret: this.clientSecret,
          code,
          redirect_uri: redirectUri,
        }),
      });

      const tokenJson = await tokenRes.json();
      
      if (!tokenJson.access_token) {
        throw new HttpError(400, "Failed to exchange code for access token");
      }

      return tokenJson.access_token;
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new HttpError(400, `Failed to exchange GitHub code: ${message}`);
    }
  }
}
