import { timingSafeEqual } from "node:crypto";
import { reconcileSubscriptions, runDueOperations } from "@/modules/payments/operations";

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

  const operations = await runDueOperations(50);
  const reconcile = await reconcileSubscriptions(50);
  return Response.json({ operations, reconcile }, { headers: { "Cache-Control": "no-store" } });
}
