// src/modules/auth/oauth/types.ts

/**
 * OAuth User Profile returned by providers
 */
export interface OAuthUserProfile {
  email: string;
  emailVerified?: boolean;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  picture?: string;
  locale?: string;
}

/**
 * Interface for OAuth providers (SOLID: Interface Segregation)
 */
export interface IOAuthProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Verify token and fetch user profile
   */
  verifyAndGetProfile(token: string): Promise<OAuthUserProfile>;
}

/**
 * OAuth Provider Configuration
 */
export interface OAuthProviderConfig {
  clientId: string;
  clientSecret?: string;
}
