import { webhooks } from "@polar-sh/sdk/2026-10";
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
    if (result.queuedOperations) after(() => runDueOperations().then(() => undefined));
    return Response.json({ received: true, duplicate: result.duplicate });
  } catch (error) {
    // A 500 makes Polar retry. The transaction rolled back, so the retry starts clean.
    console.error("[polar-webhook] processing failed", { type: event.type, id: headers["webhook-id"], error });
    return Response.json({ error: "Processing failed." }, { status: 500 });
  }
}
