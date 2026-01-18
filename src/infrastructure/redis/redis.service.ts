// src/infrastructure/redis/redis.service.ts
import { getRedis } from "./redis";
import type { CacheOptions } from "./redis.types";

/**
 * Redis Cache Service
 * SOLID: Single Responsibility - provides caching utilities
 */

/**
 * Set a value in cache with optional TTL
 */
export async function setCache(
  key: string,
  value: any,
  options?: CacheOptions
): Promise<boolean> {
  try {
    const redis = await getRedis();
    if (!redis) return false;

    const fullKey = options?.prefix ? `${options.prefix}:${key}` : key;
    const serialized = JSON.stringify(value);

    if (options?.ttl) {
      await redis.setEx(fullKey, options.ttl, serialized);
    } else {
      await redis.set(fullKey, serialized);
    }

    return true;
  } catch (error) {
    console.error("Redis setCache error:", error);
    return false;
  }
}

/**
 * Get a value from cache
 */
export async function getCache<T = any>(
  key: string,
  options?: CacheOptions
): Promise<T | null> {
  try {
    const redis = await getRedis();
    if (!redis) return null;

    const fullKey = options?.prefix ? `${options.prefix}:${key}` : key;
    const value = await redis.get(fullKey);

    if (!value) return null;

    return JSON.parse(value) as T;
  } catch (error) {
    console.error("Redis getCache error:", error);
    return null;
  }
}

/**
 * Delete a value from cache
 */
export async function deleteCache(
  key: string,
  options?: CacheOptions
): Promise<boolean> {
  try {
    const redis = await getRedis();
    if (!redis) return false;

    const fullKey = options?.prefix ? `${options.prefix}:${key}` : key;
    await redis.del(fullKey);

    return true;
  } catch (error) {
    console.error("Redis deleteCache error:", error);
    return false;
  }
}

/**
 * Check if a key exists in cache
 */
export async function hasCache(
  key: string,
  options?: CacheOptions
): Promise<boolean> {
  try {
    const redis = await getRedis();
    if (!redis) return false;

    const fullKey = options?.prefix ? `${options.prefix}:${key}` : key;
    const exists = await redis.exists(fullKey);

    return exists > 0;
  } catch (error) {
    console.error("Redis hasCache error:", error);
    return false;
  }
}

/**
 * Set cache with automatic expiration
 */
export async function setCacheWithExpiry(
  key: string,
  value: any,
  ttlSeconds: number,
  options?: Omit<CacheOptions, "ttl">
): Promise<boolean> {
  return setCache(key, value, { ...options, ttl: ttlSeconds });
}

/**
 * Increment a counter in Redis
 */
export async function incrementCounter(
  key: string,
  options?: CacheOptions
): Promise<number | null> {
  try {
    const redis = await getRedis();
    if (!redis) return null;

    const fullKey = options?.prefix ? `${options.prefix}:${key}` : key;
    const value = await redis.incr(fullKey);

    // Set expiry if specified
    if (options?.ttl) {
      await redis.expire(fullKey, options.ttl);
    }

    return value;
  } catch (error) {
    console.error("Redis incrementCounter error:", error);
    return null;
  }
}

/**
 * Get counter value
 */
export async function getCounter(
  key: string,
  options?: CacheOptions
): Promise<number> {
  try {
    const redis = await getRedis();
    if (!redis) return 0;

    const fullKey = options?.prefix ? `${options.prefix}:${key}` : key;
    const value = await redis.get(fullKey);

    return value ? parseInt(value, 10) : 0;
  } catch (error) {
    console.error("Redis getCounter error:", error);
    return 0;
  }
}

/**
 * Delete multiple keys by pattern
 */
export async function deletePattern(
  pattern: string,
  options?: CacheOptions
): Promise<number> {
  try {
    const redis = await getRedis();
    if (!redis) return 0;

    const fullPattern = options?.prefix ? `${options.prefix}:${pattern}` : pattern;
    const keys = await redis.keys(fullPattern);

    if (keys.length === 0) return 0;

    await redis.del(keys);
    return keys.length;
  } catch (error) {
    console.error("Redis deletePattern error:", error);
    return 0;
  }
}
