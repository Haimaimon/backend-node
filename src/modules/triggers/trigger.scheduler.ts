import { triggerQueue } from "./trigger.queue";

type TriggerModel = {
  id: number;
  triggerType: "cron" | "event";
  cronExpression: string | null;
  timezone: string | null;
  isEnabled: boolean;
};

const JOB_NAME = "execute_cron_trigger";

export async function upsertCronTriggerSchedule(trigger: TriggerModel) {
  if (trigger.triggerType !== "cron") return;

  // אם disabled או אין cron -> להסיר
  if (!trigger.isEnabled || !trigger.cronExpression) {
    await removeCronTriggerSchedule(trigger);
    return;
  }

  // כדי להיות 1:1 כמו בפייתון (update = remove+create אם השתנה)
  // אנחנו עושים תמיד remove ואז add מחדש (idempotent).
  await removeCronTriggerSchedule(trigger);

  const tz = trigger.timezone || "UTC";

  await triggerQueue.add(
    JOB_NAME,
    { triggerId: trigger.id },
    {
      jobId: `cron_trigger_${trigger.id}`,
      repeat: {
        pattern: trigger.cronExpression,
        // @ts-ignore תלוי גרסה - אם לא נתמך אצלך, תגיד לי ונעבור ל-delay scheduler
        tz,
      },
    }
  );
}

export async function removeCronTriggerSchedule(trigger: TriggerModel) {
  if (trigger.triggerType !== "cron") return;
  if (!trigger.cronExpression) return;

  const tz = trigger.timezone || "UTC";

  try {
    // BullMQ removeRepeatable:
    // removeRepeatable(name, repeatOpts)
    await triggerQueue.removeRepeatable(JOB_NAME, {
      pattern: trigger.cronExpression,
      // @ts-ignore
      tz,
    });
  } catch {
    // לא נכשיל את המערכת אם אין job
  }
}


export async function syncAllCronTriggers(triggers: TriggerModel[]) {
  // startup sync: מסיר מה שלא צריך ומוסיף מה שצריך
  for (const t of triggers) await upsertCronTriggerSchedule(t);
}
