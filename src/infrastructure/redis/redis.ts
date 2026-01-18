// src/infrastructure/redis/redis.ts
import { createClient } from "redis";
import { env } from "../../config/env";
import type { Redis, RedisStatus } from "./redis.types";

/**
 * Redis Client Singleton
 * SOLID: Single Responsibility - manages Redis connection
 */
class RedisClient {
  private client: Redis | null = null;
  private status: RedisStatus = "disconnected" as RedisStatus;
  private connectPromise: Promise<void> | null = null;

  /**
   * Get Redis client instance (lazy initialization)
   */
  async getClient(): Promise<Redis | null> {
    // If Redis URL is not configured, return null (graceful degradation)
    if (!env.REDIS_URL) {
      console.warn("⚠️  Redis URL not configured. Redis features will be disabled.");
      return null;
    }

    // Return existing client if connected
    if (this.client && this.status === ("connected" as RedisStatus)) {
      return this.client;
    }

    // Wait for ongoing connection attempt
    if (this.connectPromise) {
      await this.connectPromise;
      return this.client;
    }

    // Create new connection
    this.connectPromise = this.connect();
    await this.connectPromise;
    this.connectPromise = null;

    return this.client;
  }

  /**
   * Connect to Redis
   */
  private async connect(): Promise<void> {
    try {
      this.status = "connecting" as RedisStatus;

      this.client = createClient({
        url: env.REDIS_URL,
        socket: {
          reconnectStrategy: (retries) => {
            if (retries > 10) {
              console.error("❌ Redis: Max reconnection attempts reached");
              return new Error("Max reconnection attempts reached");
            }
            return Math.min(retries * 100, 3000);
          },
        },
      });

      // Error handler
      this.client.on("error", (err) => {
        console.error("❌ Redis Client Error:", err);
        this.status = "error" as RedisStatus;
      });

      // Ready handler
      this.client.on("ready", () => {
        console.log("✅ Redis connected successfully");
        this.status = "connected" as RedisStatus;
      });

      // Reconnecting handler
      this.client.on("reconnecting", () => {
        console.log("🔄 Redis reconnecting...");
        this.status = "connecting" as RedisStatus;
      });

      // Connect
      await this.client.connect();
      this.status = "connected" as RedisStatus;
    } catch (error) {
      console.error("❌ Failed to connect to Redis:", error);
      this.status = "error" as RedisStatus;
      this.client = null;
      throw error;
    }
  }

  /**
   * Disconnect from Redis
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
      this.status = "disconnected" as RedisStatus;
      console.log("👋 Redis disconnected");
    }
  }

  /**
   * Get connection status
   */
  getStatus(): RedisStatus {
    return this.status;
  }

  /**
   * Check if Redis is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      const client = await this.getClient();
      if (!client) return false;
      await client.ping();
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const redisClient = new RedisClient();

/**
 * Get Redis client (convenience function)
 */
export async function getRedis(): Promise<Redis | null> {
  return redisClient.getClient();
}

/**
 * Check if Redis is available
 */
export async function isRedisAvailable(): Promise<boolean> {
  return redisClient.isAvailable();
}
