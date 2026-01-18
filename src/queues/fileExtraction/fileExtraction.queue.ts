import { Queue } from "bullmq";
import { redis } from "../../infrastructure/redis/redis.connection";

export const FILE_EXTRACTION_QUEUE = "file-extraction";

export const fileExtractionQueue = new Queue(FILE_EXTRACTION_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 3, // כמו max_retries=3
    backoff: { type: "fixed", delay: 60_000 }, // כמו default_retry_delay=60
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});
