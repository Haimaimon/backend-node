// src/infrastructure/redis/redis.types.ts
import type { RedisClientType } from "redis";

/**
 * Redis Client Type
 */
export type Redis = RedisClientType;

/**
 * Redis Configuration
 */
export interface RedisConfig {
  url?: string;
  host?: string;
  port?: number;
  password?: string;
  db?: number;
}

/**
 * Redis Connection Status
 */
export enum RedisStatus {
  DISCONNECTED = "disconnected",
  CONNECTING = "connecting",
  CONNECTED = "connected",
  ERROR = "error",
}

/**
 * Cache options
 */
export interface CacheOptions {
  /** TTL in seconds */
  ttl?: number;
  /** Key prefix */
  prefix?: string;
}
