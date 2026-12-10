import * as Sentry from "@sentry/nextjs";
import { denyUrls, ignoreErrors, sentryEnvironment, tracesSampleRate, TUNNEL_PATH } from "@/lib/sentry-options";

// Browser-side Sentry: errors, tracing, Session Replay and the feedback form.
// Does nothing until NEXT_PUBLIC_SENTRY_DSN is set.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: sentryEnvironment,
  tracesSampleRate,
  // Sent through your own domain (see sentry.server.config.ts) to get past ad blockers.
  tunnel: TUNNEL_PATH,
  ignoreErrors,
  denyUrls,
  integrations: [
    // Session Replay with the default privacy settings: all text and inputs masked,
    // images and video blocked. No normal sessions are recorded; a session that
    // hits an error uploads the minute before it, attached to the issue.
    Sentry.replayIntegration(),
    // "Report a Problem": opened by ReportProblemButton, never a floating widget.
    // Styled from the site's tokens in app/globals.css (#sentry-feedback).
    Sentry.feedbackIntegration({
      autoInject: false,
      showBranding: false,
      enableScreenshot: false,
      colorScheme: "light",
    }),
  ],
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
});

// Traces client-side navigations between App Router pages.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
