import IORedis from "ioredis";

const REDIS_URL = process.env.REDIS_URL;
if (!REDIS_URL) throw new Error("REDIS_URL is missing");

export const redis = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null, // recommended for BullMQ
  enableReadyCheck: true,
});

export const redisKeyPrefix = process.env.REDIS_KEY_PREFIX || "xgen11";

// helper for cache keys
export const key = (suffix: string) => `${redisKeyPrefix}:${suffix}`;
