import { describe, expect, it } from "vitest";
import { START_FAILED, signInErrorMessage } from "@/lib/auth/errors";

describe("signInErrorMessage", () => {
  it("returns nothing when there is no error", () => {
    expect(signInErrorMessage(null)).toBeNull();
    expect(signInErrorMessage("")).toBeNull();
  });

  it("explains a denied consent screen", () => {
    expect(signInErrorMessage("access_denied")).toMatch(/cancelled or access wasn't granted/);
    expect(signInErrorMessage(" ACCESS_DENIED ")).toMatch(/cancelled/);
  });

  it("explains a failure to start sign-in", () => {
    expect(signInErrorMessage(START_FAILED)).toMatch(/Couldn't start sign-in/);
  });

  it("never shows raw codes for unknown errors", () => {
    const message = signInErrorMessage("<script>weird_code</script>");
    expect(message).toBe("Sign-in didn't complete. Please try again.");
  });
});
