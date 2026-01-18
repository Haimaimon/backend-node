import { redis, key } from "../../infrastructure/redis/redis.connection";

const WORKFLOW_CACHE_TTL_SEC = 300;

export function workflowListCacheKey(userId: string | number, page: number, pageSize: number) {
  return key(`workflow_list_user_${userId}_p${page}_s${pageSize}`);
}

export async function getWorkflowListCache<T>(cacheKey: string): Promise<T | null> {
  const raw = await redis.get(cacheKey);
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function setWorkflowListCache(cacheKey: string, value: unknown) {
  await redis.set(cacheKey, JSON.stringify(value), "EX", WORKFLOW_CACHE_TTL_SEC);
}

export async function invalidateWorkflowCacheForUser(userId: string | number) {
  // כמו אצלך: מוחקים סט ידוע של keys (pages 1-20, sizes 5/10/20/50)
  const sizes = [5, 10, 20, 50];
  const keys: string[] = [];
  for (let p = 1; p <= 20; p++) {
    for (const s of sizes) keys.push(workflowListCacheKey(userId, p, s));
  }
  if (keys.length) await redis.del(keys);
}
