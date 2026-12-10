import "server-only";
import * as Sentry from "@sentry/nextjs";
import { and, asc, eq, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { polarOperations, subscriptions } from "@/db/schema";
import { polar, polarConfigured, polarErrorMessage } from "@/lib/polar/client";
import { applySubscription } from "@/modules/payments/webhooks";

const MAX_ATTEMPTS = 10;

/** 1 min, 2 min, 4 min... capped at 6 hours. */
const backoffMs = (attempts: number) => Math.min(2 ** attempts * 60_000, 6 * 60 * 60_000);

/**
 * Sends queued Polar calls. Called right after a webhook (via after()) and by
 * the cron job, which retries anything that failed.
 */
export async function runDueOperations(limit = 20): Promise<{ done: number; failed: number }> {
  if (!polarConfigured()) return { done: 0, failed: 0 };
  const due = await db
    .select()
    .from(polarOperations)
    .where(and(eq(polarOperations.status, "PENDING"), lte(polarOperations.nextAttemptAt, new Date())))
    .orderBy(asc(polarOperations.nextAttemptAt))
    .limit(limit);

  let done = 0;
  let failed = 0;
  for (const operation of due) {
    try {
      if (operation.type === "CANCEL_SUBSCRIPTION") {
        const { polarSubscriptionId } = operation.payload as { polarSubscriptionId: string };
        await polar().subscriptions.update(polarSubscriptionId, { cancel_at_period_end: true });
      }
      await db.update(polarOperations).set({ status: "DONE", lastError: null }).where(eq(polarOperations.id, operation.id));
      done += 1;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // Plan.md: 403 AlreadyCanceledSubscription means the goal is already met.
      if (operation.type === "CANCEL_SUBSCRIPTION" && status === 403) {
        await db.update(polarOperations).set({ status: "DONE", lastError: null }).where(eq(polarOperations.id, operation.id));
        done += 1;
        continue;
      }
      const attempts = operation.attempts + 1;
      await db
        .update(polarOperations)
        .set({
          attempts,
          lastError: polarErrorMessage(error),
          status: attempts >= MAX_ATTEMPTS ? "FAILED" : "PENDING",
          nextAttemptAt: new Date(Date.now() + backoffMs(attempts)),
        })
        .where(eq(polarOperations.id, operation.id));
      failed += 1;
      console.error("[polar-operations] attempt failed", { id: operation.id, attempts, status });
      // Out of retries: a Lifetime buyer's old subscription may still renew. Needs a person.
      if (attempts >= MAX_ATTEMPTS) {
        Sentry.captureException(error, {
          tags: { flow: "polar-operations", operation: operation.type },
          extra: { operationId: operation.id, attempts },
        });
      }
    }
  }
  return { done, failed };
}

/**
 * Catches drift from missed webhooks: re-reads open subscriptions from Polar
 * and applies their current state through the same code as webhooks.
 */
export async function reconcileSubscriptions(limit = 50): Promise<{ checked: number; errors: number }> {
  if (!polarConfigured()) return { checked: 0, errors: 0 };
  const open = await db
    .select({ polarSubscriptionId: subscriptions.polarSubscriptionId })
    .from(subscriptions)
    .where(and(isNull(subscriptions.endedAt), lte(subscriptions.updatedAt, sql`now() - interval '1 hour'`)))
    .orderBy(asc(subscriptions.updatedAt))
    .limit(limit);

  let errors = 0;
  for (const row of open) {
    try {
      const sub = await polar().subscriptions.get(row.polarSubscriptionId);
      await db.transaction((tx) => applySubscription(tx, sub));
      // Mark as checked even when nothing changed, so the oldest rows rotate.
      await db.update(subscriptions).set({ updatedAt: new Date() }).where(eq(subscriptions.polarSubscriptionId, row.polarSubscriptionId));
    } catch (error) {
      errors += 1;
      console.error("[polar-reconcile] could not refresh subscription", { id: row.polarSubscriptionId, error: polarErrorMessage(error) });
    }
  }
  return { checked: open.length, errors };
}
