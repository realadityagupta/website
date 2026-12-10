// Ask AI quota maths. Pure: no database or clock of its own, so it's unit tested
// (tests/unit/ai-usage.test.ts). Only answers actually received count, in a
// rolling 24 hours: a question frees up 24 hours after it was answered.

export const WINDOW_MS = 24 * 60 * 60 * 1000;
const DEFAULT_USER_LIMIT = 10;
const DEFAULT_SITE_LIMIT = 300;

function positiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 10_000 ? parsed : fallback;
}

/** Questions per learner per 24 hours (AI_USER_DAILY_LIMIT, default 10). */
export const userDailyLimit = () => positiveInt(process.env.AI_USER_DAILY_LIMIT, DEFAULT_USER_LIMIT);
/** Questions for the whole site per 24 hours (AI_SITE_DAILY_LIMIT, default 300). */
export const siteDailyLimit = () => positiveInt(process.env.AI_SITE_DAILY_LIMIT, DEFAULT_SITE_LIMIT);

export type AskUsage = {
  /** Admins aren't limited per person. */
  unlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
  /** ISO time the next question frees up, when none are left. */
  nextAt: string | null;
  /** The whole site has used its daily allowance. */
  siteLimited: boolean;
};

/**
 * Usage from the times of this learner's answers in the last 24 hours (oldest
 * first). When none are left, the next frees up 24 hours after the oldest
 * answer that still counts.
 */
export function computeUsage(input: {
  answeredAt: Date[];
  limit: number;
  now: Date;
  unlimited: boolean;
  siteUsed: number;
  siteLimit: number;
}): AskUsage {
  const since = input.now.getTime() - WINDOW_MS;
  const recent = input.answeredAt.filter((at) => at.getTime() > since).sort((a, b) => a.getTime() - b.getTime());
  const used = recent.length;
  const remaining = input.unlimited ? input.limit : Math.max(0, input.limit - used);
  // With N left over the limit (rare: two questions at once), wait for enough of them to expire.
  const blocking = used - input.limit;
  const nextAt =
    !input.unlimited && remaining === 0 && recent.length > 0
      ? new Date(recent[Math.max(0, blocking)].getTime() + WINDOW_MS).toISOString()
      : null;
  return {
    unlimited: input.unlimited,
    limit: input.limit,
    used,
    remaining,
    nextAt,
    siteLimited: input.siteUsed >= input.siteLimit,
  };
}

/** Whether a new question may be asked under this usage. */
export const canAsk = (usage: AskUsage) => !usage.siteLimited && (usage.unlimited || usage.remaining > 0);
