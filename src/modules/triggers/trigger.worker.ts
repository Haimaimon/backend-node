import { Worker, Job } from "bullmq";
import { redis } from "../../infrastructure/redis/redis.connection";
import { TRIGGER_QUEUE } from "./trigger.queue";
import { prisma } from "../../infrastructure/db/prisma";

/**
 * כאן אנחנו לא "ממציאים" את הלוגיקה של AgentService,
 * כי אצלך זה כבר קיים בפרויקט Node.
 * אז אני משאיר את זה כ-hook שאתה מחבר לשירות שלך בפועל.
 */
async function executeTriggerLogic(triggerId: number): Promise<string> {
  // TODO: תחבר את AgentService שלך:
  // - אם trigger.agentId -> run agent chat
  // - אם trigger.workflowId -> execute workflow
  // בינתיים נחזיר placeholder בטוח כדי שהמערכת תרוץ.
  return `Trigger ${triggerId} executed`;
}

async function sendTriggerOutputEmail(args: {
  toEmail: string;
  subject: string;
  html: string;
}) {
  // כאן תחבר לשירות המייל שלך (nodemailer / resend / etc.)
  // כרגע: no-op כדי שלא ייפול.
  // אם יש לך כבר EmailService - אני אחבר לך אותו בשניה שתשלח אותו.
  return;
}

export const triggerWorker = new Worker(
  TRIGGER_QUEUE,
  async (job: Job) => {
    const { triggerId } = job.data as { triggerId: number };

    const start = Date.now();

    const trigger = await prisma.trigger.findUnique({
      where: { id: triggerId },
      include: {
        user: { select: { email: true } },
        agent: { select: { id: true, name: true } },
        workflow: { select: { id: true, name: true } },
      },
    });

    if (!trigger) return { success: false, error: "Trigger not found" };

    // כמו בפייתון: אם paused/disabled → לא מריצים
    if (!trigger.isEnabled) return { skipped: true };

    try {
      const response = await executeTriggerLogic(triggerId);
      const executionTimeMs = Date.now() - start;

      const execution = await prisma.triggerExecution.create({
        data: {
          triggerId: trigger.id,
          userEmail: trigger.user?.email ?? "",
          status: "success",
          triggerMessage: trigger.message,
          executionTimeMs,
          agentExecution: trigger.agentId ? { response } : undefined,
          workflowExecution: trigger.workflowId ? { response } : undefined,
        },
      });

      const outputEmail = (trigger.output as any)?.email as string | undefined;
      if (outputEmail) {
        await sendTriggerOutputEmail({
          toEmail: outputEmail,
          subject: "Trigger Output",
          html: `<p><b>Trigger:</b> ${trigger.id}</p><p>${response}</p>`,
        });
      }

      return { success: true, execution_id: execution.executionId, response };
    } catch (e: any) {
      const executionTimeMs = Date.now() - start;

      // 1:1 לפייתון: לוג failed execution
      await prisma.triggerExecution.create({
        data: {
          triggerId: trigger.id,
          userEmail: trigger.user?.email ?? "",
          status: "failed",
          triggerMessage: trigger.message,
          executionTimeMs,
          agentExecution: { error: String(e?.message ?? e) },
        },
      }).catch(() => {});

      throw e;
    }
  },
  { connection: redis, concurrency: 2 }
);
