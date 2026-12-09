import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

/**
 * Direct database access for test setup and cleanup. Uses TEST_DATABASE_URL
 * when set (a separate Neon branch is best), otherwise DATABASE_URL, the same
 * database the app under test uses (see playwright.config.ts).
 */
export function testSql() {
  if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL or TEST_DATABASE_URL to run the payment tests.");
  return neon(url);
}

/** The fake sign-in users (tests/e2e/fake-neon-auth.mjs). */
export const users = {
  grace: { id: "0b3c6a52-6f0e-4c1d-9b8a-1f2e3d4c5b6a", provider: "Google" as const },
  gil: { id: "7d9e8f10-2a3b-4c5d-8e6f-7a8b9c0d1e2f", provider: "GitHub" as const },
};
