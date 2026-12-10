import { describe, expect, it } from "vitest";
import { canAsk, computeUsage, WINDOW_MS } from "@/modules/ai/usage";

const now = new Date("2026-12-10T12:00:00Z");
const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);
const base = { limit: 10, now, unlimited: false, siteUsed: 0, siteLimit: 300 };

describe("computeUsage", () => {
  it("counts only answers from the last 24 hours", () => {
    const usage = computeUsage({ ...base, answeredAt: [hoursAgo(25), hoursAgo(30), hoursAgo(2), hoursAgo(1)] });
    expect(usage).toMatchObject({ used: 2, remaining: 8, nextAt: null, siteLimited: false });
    expect(canAsk(usage)).toBe(true);
  });

  it("locks at the limit and frees the next question 24h after the oldest counted one", () => {
    const answers = Array.from({ length: 10 }, (_, i) => hoursAgo(20 - i)); // oldest 20h ago
    const usage = computeUsage({ ...base, answeredAt: answers });
    expect(usage.remaining).toBe(0);
    expect(canAsk(usage)).toBe(false);
    expect(usage.nextAt).toBe(new Date(hoursAgo(20).getTime() + WINDOW_MS).toISOString()); // 4h from now
  });

  it("waits for enough answers to expire when two questions raced past the limit", () => {
    const answers = Array.from({ length: 12 }, (_, i) => hoursAgo(23 - i));
    const usage = computeUsage({ ...base, answeredAt: answers });
    // 12 used: the 3rd oldest must expire before one is free again.
    expect(usage.nextAt).toBe(new Date(hoursAgo(21).getTime() + WINDOW_MS).toISOString());
  });

  it("never limits admins per person, but the site cap still applies", () => {
    const answers = Array.from({ length: 50 }, () => hoursAgo(1));
    expect(canAsk(computeUsage({ ...base, answeredAt: answers, unlimited: true }))).toBe(true);
    expect(canAsk(computeUsage({ ...base, answeredAt: [], unlimited: true, siteUsed: 300 }))).toBe(false);
  });

  it("locks everyone when the site has used its daily allowance", () => {
    const usage = computeUsage({ ...base, answeredAt: [], siteUsed: 300 });
    expect(usage.siteLimited).toBe(true);
    expect(canAsk(usage)).toBe(false);
  });
});
