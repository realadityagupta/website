import { describe, expect, it } from "vitest";
import { AuthConfigError, readAuthEnv } from "@/lib/auth/env";

const secret = "a".repeat(32);
const baseUrl = "https://ep-test.neonauth.us-east-1.aws.neon.tech/neondb/auth";

describe("readAuthEnv", () => {
  it("returns the settings when both are valid", () => {
    expect(readAuthEnv({ NEON_AUTH_BASE_URL: `${baseUrl}/`, NEON_AUTH_COOKIE_SECRET: secret })).toEqual({
      baseUrl,
      cookieSecret: secret,
    });
  });

  it("names every missing variable in one error", () => {
    expect(() => readAuthEnv({})).toThrowError(AuthConfigError);
    try {
      readAuthEnv({});
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain("NEON_AUTH_BASE_URL is not set");
      expect(message).toContain("NEON_AUTH_COOKIE_SECRET is not set");
      expect(message).toContain(".env.example");
    }
  });

  it("rejects a short cookie secret", () => {
    expect(() => readAuthEnv({ NEON_AUTH_BASE_URL: baseUrl, NEON_AUTH_COOKIE_SECRET: "short" })).toThrowError(
      /at least 32 characters/,
    );
  });

  it("rejects an invalid or insecure Auth URL", () => {
    expect(() => readAuthEnv({ NEON_AUTH_BASE_URL: "not a url", NEON_AUTH_COOKIE_SECRET: secret })).toThrowError(
      /not a valid URL/,
    );
    expect(() =>
      readAuthEnv({ NEON_AUTH_BASE_URL: "http://auth.example.com/neondb/auth", NEON_AUTH_COOKIE_SECRET: secret }),
    ).toThrowError(/must use https/);
  });

  it("allows plain http only for localhost", () => {
    expect(
      readAuthEnv({ NEON_AUTH_BASE_URL: "http://localhost:3101/neondb/auth", NEON_AUTH_COOKIE_SECRET: secret }).baseUrl,
    ).toBe("http://localhost:3101/neondb/auth");
  });
});
