import { defineConfig } from "@playwright/test";

const APP_PORT = 3100;
const FAKE_AUTH_PORT = 3101;
const FAKE_POLAR_PORT = 3102;
// Test-only secrets for the fake Polar server. Never real values.
const POLAR_WEBHOOK_SECRET = "fake-webhook-signing-value-for-playwright";
const CRON_SECRET = "playwright-only-cron-secret";

/*
 * Runs a production build of the app against tests/e2e/fake-neon-auth.mjs, so
 * sign-in can be tested without real Google, GitHub or Neon credentials.
 * Variables set here take precedence over .env.local.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    // Uses the installed Chrome, so no browser download is needed.
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/e2e/fake-neon-auth.mjs",
      url: `http://localhost:${FAKE_AUTH_PORT}/health`,
      env: { FAKE_AUTH_PORT: String(FAKE_AUTH_PORT) },
      reuseExistingServer: false,
    },
    {
      command: "node tests/e2e/fake-polar.mjs",
      url: `http://localhost:${FAKE_POLAR_PORT}/health`,
      env: { FAKE_POLAR_PORT: String(FAKE_POLAR_PORT), APP_URL: `http://localhost:${APP_PORT}`, POLAR_WEBHOOK_SECRET },
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npx next start -p ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}/auth/sign-in`,
      timeout: 240_000,
      reuseExistingServer: false,
      env: {
        NEON_AUTH_BASE_URL: `http://localhost:${FAKE_AUTH_PORT}/neondb/auth`,
        NEON_AUTH_COOKIE_SECRET: "playwright-only-cookie-secret-0123456789",
        // grace@example.test is the fake Google user. Gil (GitHub) stays a student.
        ADMIN_EMAILS: "grace@example.test",
        // Uploads are tested separately. Leaving these empty checks the admin works without them.
        // Tests trigger failures on purpose (forged webhooks, refunds); keep them out of Sentry.
        NEXT_PUBLIC_SENTRY_DSN: "",
        // Ask AI renders (a key is "set") but can never reach a real model or spend quota:
        // the fake Gemini key is rejected and there is no Groq fallback.
        GEMINI_API_KEY: "playwright-fake-gemini-key",
        GROQ_API_KEY: "",
        IMAGEKIT_PUBLIC_KEY: "",
        IMAGEKIT_PRIVATE_KEY: "",
        IMAGEKIT_URL_ENDPOINT: "",
        // Payments go to tests/e2e/fake-polar.mjs, never to Polar.
        POLAR_ACCESS_TOKEN: "playwright_fake_token",
        POLAR_API_URL: `http://localhost:${FAKE_POLAR_PORT}`,
        POLAR_WEBHOOK_SECRET,
        CRON_SECRET,
        ...(process.env.TEST_DATABASE_URL ? { DATABASE_URL: process.env.TEST_DATABASE_URL } : {}),
      },
    },
  ],
});
