// src/modules/auth/oauth/GoogleOAuthProvider.ts
import { OAuth2Client } from "google-auth-library";
import { HttpError } from "../../../shared/errors/http-error";
import type { IOAuthProvider, OAuthProviderConfig, OAuthUserProfile } from "./types";

/**
 * Google OAuth Provider using official google-auth-library
 * SOLID: Single Responsibility - handles only Google OAuth
 */
export class GoogleOAuthProvider implements IOAuthProvider {
  public readonly name = "google";
  private client: OAuth2Client;

  constructor(config: OAuthProviderConfig) {
    if (!config.clientId) {
      throw new Error("Google OAuth: clientId is required");
    }
    
    this.client = new OAuth2Client(config.clientId);
  }

  /**
   * Verify ID token and extract user profile
   */
  async verifyAndGetProfile(idToken: string): Promise<OAuthUserProfile> {
    try {
      // Verify the ID token using Google's library
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.client._clientId,
      });

      const payload = ticket.getPayload();
      
      if (!payload) {
        throw new HttpError(400, "Invalid ID token: no payload");
      }

      if (!payload.email) {
        throw new HttpError(400, "Unable to get email from Google account");
      }

      return {
        email: payload.email,
        emailVerified: payload.email_verified ?? false,
        firstName: payload.given_name,
        lastName: payload.family_name,
        fullName: payload.name,
        picture: payload.picture,
        locale: payload.locale,
      };
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      
      // Handle google-auth-library errors
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new HttpError(400, `Failed to verify Google token: ${message}`);
    }
  }

  /**
   * Verify access token by fetching user info
   * Fallback for when ID token is not available
   */
  async verifyAccessTokenAndGetProfile(accessToken: string): Promise<OAuthUserProfile> {
    try {
      const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        throw new HttpError(400, "Failed to fetch user info from Google");
      }

      const data = await response.json();

      if (!data.email) {
        throw new HttpError(400, "Unable to get email from Google account");
      }

      return {
        email: data.email,
        emailVerified: data.verified_email ?? false,
        firstName: data.given_name,
        lastName: data.family_name,
        fullName: data.name,
        picture: data.picture,
        locale: data.locale,
      };
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }
      
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new HttpError(400, `Failed to verify Google access token: ${message}`);
    }
  }
}
