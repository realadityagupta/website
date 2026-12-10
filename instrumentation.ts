import * as Sentry from "@sentry/nextjs";

/** Next.js calls this once per server instance: load the Sentry config for this runtime. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Capture errors from Server Components, route handlers, server actions and the proxy.
export const onRequestError = Sentry.captureRequestError;
