import "server-only";
import { createPolar } from "@polar-sh/sdk/2026-10";

// API version 2026-10, the SDK's current one. Webhook payloads are parsed for
// this version too, so the webhook endpoint in Polar must use the same version.

type PolarClient = ReturnType<typeof createPolar>;
let client: PolarClient | null = null;

export class PolarNotConfiguredError extends Error {
  constructor() {
    super("Polar isn't configured. Set POLAR_ACCESS_TOKEN (and POLAR_SERVER for production) in .env.local.");
    this.name = "PolarNotConfiguredError";
  }
}

export function polarConfigured(): boolean {
  return Boolean(process.env.POLAR_ACCESS_TOKEN?.trim());
}

/** "sandbox" unless POLAR_SERVER=production, so nothing charges real cards by accident. */
export function polarEnvironment(): "sandbox" | "production" {
  return process.env.POLAR_SERVER?.trim() === "production" ? "production" : "sandbox";
}

export function polar(): PolarClient {
  const accessToken = process.env.POLAR_ACCESS_TOKEN?.trim();
  if (!accessToken) throw new PolarNotConfiguredError();
  client ??= createPolar({
    accessToken,
    environment: polarEnvironment(),
    // Only the Playwright tests set this, to point at tests/e2e/fake-polar.mjs.
    ...(process.env.POLAR_API_URL ? { baseUrl: process.env.POLAR_API_URL } : {}),
  });
  return client;
}

export function polarWebhookSecret(): string | null {
  return process.env.POLAR_WEBHOOK_SECRET?.trim() || null;
}

/** A short message from any Polar SDK error, for admin screens and logs. */
export function polarErrorMessage(error: unknown): string {
  if (!(error instanceof Error)) return "Unknown Polar error";
  const status = (error as { statusCode?: number }).statusCode;
  const detail = (error as { error?: { detail?: unknown } }).error?.detail;
  // Validation errors (422) arrive as [{ msg, loc, input }]: keep just the messages.
  const messages = Array.isArray(detail)
    ? detail.map((item) => (item && typeof item === "object" && "msg" in item ? String(item.msg) : JSON.stringify(item)))
    : [typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : error.message];
  let text = messages.join(" ").trim() || "Unknown Polar error";
  if (/presentment currency/i.test(text)) {
    text = "Your Polar organization's default currency isn't USD. In Polar, open Settings and set the default currency to USD, then sync again.";
  }
  return (status ? `HTTP ${status}: ` : "") + text.slice(0, 300);
}
