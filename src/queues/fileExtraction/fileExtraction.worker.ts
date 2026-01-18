import { Worker, Job } from "bullmq";
import { redis } from "../../infrastructure/redis/redis.connection";
import { FILE_EXTRACTION_QUEUE } from "./fileExtraction.queue";
import { prisma } from "../../infrastructure/db/prisma";

// ✅ 1:1 לפייתון: get_file_content + extractor.extract
function asBuffer(b: Buffer | Uint8Array | null): Buffer | null {
  if (!b) return null;
  return Buffer.isBuffer(b) ? b : Buffer.from(b);
}

/**
 * Extract text from file content.
 * כרגע נותן "בסיסי אבל בטוח":
 * - text/* -> utf8
 * - application/json -> utf8
 * - אחרת -> not_applicable
 *
 * (אחר כך אפשר לשדרג עם pdf/docx extractors)
 */
async function extractText(
  fileContent: Buffer,
  filename: string,
  mimeType: string
): Promise<{ text: string | null; status: "success" | "failed" | "not_applicable" }> {
  try {
    const mt = (mimeType || "").toLowerCase();

    if (mt.startsWith("text/") || mt === "application/json") {
      const text = fileContent.toString("utf8");
      return { text, status: "success" };
    }

    // אפשר לזהות לפי סיומת אם תרצה:
    const lower = (filename || "").toLowerCase();
    if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".csv") || lower.endsWith(".log")) {
      const text = fileContent.toString("utf8");
      return { text, status: "success" };
    }

    return { text: null, status: "not_applicable" };
  } catch {
    return { text: null, status: "failed" };
  }
}

export const fileExtractionWorker = new Worker(
  FILE_EXTRACTION_QUEUE,
  async (job: Job) => {
    const { fileId } = job.data as { fileId: number };

    const attachment = await prisma.fileAttachment.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        fileContent: true,
        originalFilename: true,
        mimeType: true,
      },
    });

    if (!attachment) {
      return { status: "failed", error: "File not found" };
    }

    const fileContent = asBuffer(attachment.fileContent);
    if (!fileContent || fileContent.length === 0) {
      await prisma.fileAttachment.update({
        where: { id: fileId },
        data: { extractionStatus: "failed" },
      });
      return { status: "failed", error: "No file content" };
    }

    // pending -> processing (אופציונלי)
    await prisma.fileAttachment.update({
      where: { id: fileId },
      data: { extractionStatus: "pending" },
    });

    try {
      const { text, status } = await extractText(
        fileContent,
        attachment.originalFilename,
        attachment.mimeType
      );

      await prisma.fileAttachment.update({
        where: { id: fileId },
        data: {
          extractedText: text,
          extractionStatus: status,
        },
      });

      return {
        status,
        file_id: fileId,
        filename: attachment.originalFilename,
        text_length: text ? text.length : 0,
      };
    } catch (e) {
      await prisma.fileAttachment.update({
        where: { id: fileId },
        data: { extractionStatus: "failed" },
      }).catch(() => {});
      throw e;
    }
  },
  { connection: redis, concurrency: 2 }
);
