import * as Sentry from "@sentry/nextjs";
import { sentryEnvironment, tracesSampleRate, TUNNEL_PATH } from "@/lib/sentry-options";

// Edge runtime Sentry, for any code that runs on the edge. Loaded by instrumentation.ts.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: sentryEnvironment,
  tracesSampleRate,
  integrations: [
    // Logs: console.warn and console.error (e.g. the [polar-webhook] and [checkout]
    // messages) become searchable Sentry Logs, linked to the request's trace.
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
    // Forwards the browser's events from /monitoring to Sentry. Only events for
    // this project's DSN, so it can't be used as an open proxy.
    Sentry.serveTunnelIntegration({ path: TUNNEL_PATH }),
  ],
});
