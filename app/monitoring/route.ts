import { createSentryTunnelRoute } from "@sentry/nextjs/tunnel";

/**
 * The browser SDK's tunnel (TUNNEL_PATH in lib/sentry-options.ts): browser
 * errors, replays and "Report a Problem" are posted here, on our own domain so
 * ad blockers don't drop them, and forwarded to Sentry. A real route rather
 * than the server integration's intercept, which never sees requests under
 * `next dev` and is off on Vercel. Only envelopes for this project's own DSN
 * are forwarded, so it can't be used as an open proxy.
 */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();

const tunnel = dsn ? createSentryTunnelRoute({ allowedDsns: [dsn] }) : null;

export async function POST(request: Request): Promise<Response> {
  // Sentry is off without a DSN; the browser SDK sends nothing then either.
  if (!tunnel) return new Response(null, { status: 404 });
  return tunnel.POST(request);
}
