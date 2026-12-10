// Options shared by the browser, server and edge Sentry setups, so they agree.
// Imported by instrumentation-client.ts and sentry.*.config.ts. No server-only code.

/**
 * "production", "preview" or "development". Vercel sets VERCEL_ENV on the server
 * and exposes NEXT_PUBLIC_VERCEL_ENV to the browser, so preview deploys stay
 * separate from production in Sentry and don't trigger production alerts.
 */
export const sentryEnvironment =
  process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV || process.env.NODE_ENV || "development";

/** Every trace locally so you can see one; 10% elsewhere. Adjust to your traffic. */
export const tracesSampleRate = process.env.NODE_ENV === "development" ? 1.0 : 0.1;

/**
 * Browser events go to this path on your own domain, and the server forwards
 * them to Sentry, so ad blockers (common among developers) don't drop them.
 */
export const TUNNEL_PATH = "/monitoring";

/** Browser noise that isn't a bug in this app. Keeps alerts honest and quota free. */
export const ignoreErrors: (string | RegExp)[] = [
  // Harmless layout warnings Chrome reports as errors.
  "ResizeObserver loop limit exceeded",
  "ResizeObserver loop completed with undelivered notifications",
  // A navigation or fetch the visitor cancelled.
  "AbortError: The user aborted a request",
  /^AbortError/,
  // Thrown by third-party scripts and extensions with no useful stack.
  /^Non-Error promise rejection captured/,
  /^Script error\.?$/,
];

/** Errors whose stack starts in a browser extension, not in this app. */
export const denyUrls: RegExp[] = [/^chrome-extension:\/\//i, /^moz-extension:\/\//i, /^safari-(web-)?extension:\/\//i];
