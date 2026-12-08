export class AuthConfigError extends Error {
  name = "AuthConfigError";
}

export type AuthEnv = { baseUrl: string; cookieSecret: string };

const MIN_SECRET_LENGTH = 32;

/**
 * Reads and checks the Neon Auth settings, so a missing or malformed value
 * fails at startup with one message listing every problem, instead of a
 * vague error deep inside the SDK on the first request.
 */
export function readAuthEnv(env: Record<string, string | undefined> = process.env): AuthEnv {
  const baseUrl = env.NEON_AUTH_BASE_URL?.trim() ?? "";
  const cookieSecret = env.NEON_AUTH_COOKIE_SECRET?.trim() ?? "";
  const problems: string[] = [];

  if (!baseUrl) {
    problems.push("NEON_AUTH_BASE_URL is not set. Copy the Auth URL from Neon Console > Auth > Configuration.");
  } else {
    let url: URL | null = null;
    try {
      url = new URL(baseUrl);
    } catch {
      problems.push(`NEON_AUTH_BASE_URL is not a valid URL: "${baseUrl}".`);
    }
    const isLocal = url?.hostname === "localhost" || url?.hostname === "127.0.0.1";
    if (url && url.protocol !== "https:" && !isLocal) {
      problems.push("NEON_AUTH_BASE_URL must use https.");
    }
  }

  if (!cookieSecret) {
    problems.push("NEON_AUTH_COOKIE_SECRET is not set. Generate one with: openssl rand -base64 32");
  } else if (cookieSecret.length < MIN_SECRET_LENGTH) {
    problems.push(`NEON_AUTH_COOKIE_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  }

  if (problems.length > 0) {
    throw new AuthConfigError(
      `Auth is not configured:\n- ${problems.join("\n- ")}\nSee .env.example, then restart the server.`,
    );
  }
  return { baseUrl: baseUrl.replace(/\/+$/, ""), cookieSecret };
}
