import { webhooks } from "@polar-sh/sdk/2026-10";
import * as Sentry from "@sentry/nextjs";
import { after } from "next/server";
import { polarWebhookSecret } from "@/lib/polar/client";
import { runDueOperations } from "@/modules/payments/operations";
import { processPolarEvent } from "@/modules/payments/webhooks";

/**
 * Polar's webhook endpoint. Verifies the signature against the raw body, then
 * applies the event in one transaction. Polar waits 10 seconds and disables an
 * endpoint after 10 straight failures, so slow follow-up work runs after the
 * response, and errors are logged loudly.
 */
export async function POST(request: Request) {
  const secret = polarWebhookSecret();
  if (!secret) {
    console.error("[polar-webhook] POLAR_WEBHOOK_SECRET is not set; rejecting delivery");
    // Every delivery fails until this is fixed, and Polar disables the endpoint after 10.
    const error = new Error("POLAR_WEBHOOK_SECRET is not set; every Polar webhook is being rejected");
    error.name = "PolarWebhookMisconfigured";
    Sentry.captureException(error, { level: "fatal", tags: { flow: "polar-webhook" }, fingerprint: ["polar-webhook-misconfigured"] });
    return Response.json({ error: "Webhooks aren't configured." }, { status: 503 });
  }

  const body = await request.text();
  const headers = {
    "webhook-id": request.headers.get("webhook-id") ?? "",
    "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
    "webhook-signature": request.headers.get("webhook-signature") ?? "",
  };

  let event;
  try {
    event = await webhooks.validateEvent(body, headers, secret);
  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      return Response.json({ error: "Invalid signature." }, { status: 403 });
    }
    // An event type this API version doesn't know: acknowledge, so Polar doesn't retry forever.
    if (error instanceof webhooks.PolarWebhookError) {
      console.warn("[polar-webhook] unsupported or malformed event ignored", (error as Error).message);
      return Response.json({ received: true, ignored: true }, { status: 202 });
    }
    throw error;
  }

  try {
    const result = await processPolarEvent(headers["webhook-id"], event);
    Sentry.metrics.count("polar_webhook.processed", 1, { attributes: { type: event.type, duplicate: result.duplicate } });
    if (result.queuedOperations) after(() => runDueOperations().then(() => undefined));
    return Response.json({ received: true, duplicate: result.duplicate });
  } catch (error) {
    // A 500 makes Polar retry. The transaction rolled back, so the retry starts clean.
    console.error("[polar-webhook] processing failed", { type: event.type, id: headers["webhook-id"], error });
    // Returned as a 500 (so Polar retries) rather than thrown, so report it here:
    // a payment event that keeps failing means someone paid and may not have access.
    Sentry.captureException(error, {
      tags: { flow: "polar-webhook", event_type: event.type },
      extra: { deliveryId: headers["webhook-id"] },
    });
    return Response.json({ error: "Processing failed." }, { status: 500 });
  }
}
