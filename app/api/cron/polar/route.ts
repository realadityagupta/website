import { timingSafeEqual } from "node:crypto";
import * as Sentry from "@sentry/nextjs";
import { reconcileSubscriptions, runDueOperations } from "@/modules/payments/operations";

/**
 * The Sentry cron monitor for this job. Sentry creates it on the first check-in
 * and raises an issue if a run is missed, fails, or runs too long. The schedule
 * must match vercel.json.
 */
const MONITOR_SLUG = "polar-sync";
const monitorConfig = {
  schedule: { type: "crontab" as const, value: "*/15 * * * *" },
  timezone: "UTC",
  checkinMargin: 5, // minutes late before a run counts as missed
  maxRuntime: 5, // minutes before a run counts as failed
  failureIssueThreshold: 2, // one blip isn't an incident; two in a row is
  recoveryThreshold: 1,
};

/**
 * Vercel Cron (see vercel.json): retries queued Polar calls and reconciles
 * subscriptions against Polar. Vercel sends "Authorization: Bearer $CRON_SECRET".
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const authorised =
    Boolean(secret) && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
  if (!authorised) return Response.json({ error: "Unauthorized" }, { status: 401 });

  // Check-ins only for real runs, so a stranger's request can't mark the job healthy.
  const result = await Sentry.withMonitor(
    MONITOR_SLUG,
    async () => {
      const operations = await runDueOperations(50);
      const reconcile = await reconcileSubscriptions(50);
      return { operations, reconcile };
    },
    monitorConfig,
  );
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
