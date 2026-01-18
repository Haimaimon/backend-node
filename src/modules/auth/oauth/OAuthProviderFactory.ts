// src/modules/auth/oauth/OAuthProviderFactory.ts
import { env } from "../../../config/env";
import { GoogleOAuthProvider } from "./GoogleOAuthProvider";
import { GithubOAuthProvider } from "./GithubOAuthProvider";
import type { IOAuthProvider } from "./types";

/**
 * OAuth Provider Factory
 * SOLID: Factory Pattern + Dependency Inversion
 * Controllers depend on IOAuthProvider interface, not concrete implementations
 */
export class OAuthProviderFactory {
  private static providers: Map<string, IOAuthProvider> = new Map();

  /**
   * Get or create OAuth provider instance
   */
  static getProvider(providerName: "google" | "github"): IOAuthProvider {
    // Return cached instance if exists
    if (this.providers.has(providerName)) {
      return this.providers.get(providerName)!;
    }

    // Create new instance based on provider name
    let provider: IOAuthProvider;

    switch (providerName) {
      case "google":
        provider = new GoogleOAuthProvider({
          clientId: env.GOOGLE_CLIENT_ID ?? "",
          clientSecret: env.GOOGLE_CLIENT_SECRET,
        });
        break;

      case "github":
        provider = new GithubOAuthProvider({
          clientId: env.GITHUB_CLIENT_ID ?? "",
          clientSecret: env.GITHUB_CLIENT_SECRET,
        });
        break;

      default:
        throw new Error(`Unsupported OAuth provider: ${providerName}`);
    }

    // Cache the instance
    this.providers.set(providerName, provider);
    return provider;
  }

  /**
   * Check if provider is configured
   */
  static isProviderConfigured(providerName: "google" | "github"): boolean {
    switch (providerName) {
      case "google":
        return !!env.GOOGLE_CLIENT_ID;
      case "github":
        return !!env.GITHUB_CLIENT_ID;
      default:
        return false;
    }
  }

  /**
   * Clear cached providers (useful for testing)
   */
  static clearCache(): void {
    this.providers.clear();
  }
}
