import { Queue } from "bullmq";
import { redis } from "../../infrastructure/redis/redis.connection";

export const TRIGGER_QUEUE = "triggers";

export const triggerQueue = new Queue(TRIGGER_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});
