import "server-only";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db/client";

/** Identifies the caller: the signed-in user, otherwise the client IP. */
export async function clientKey(userId?: string | null): Promise<string> {
  if (userId) return `user:${userId}`;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return `ip:${ip}`;
}

export type RateLimitResult = { ok: boolean; retryAfter: number };

/**
 * Fixed-window counter in Postgres, atomic in one statement, so it holds
 * across serverless instances without another vendor (Plan.md, assumption 14).
 */
export async function rateLimit(bucket: string, key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const id = `${bucket}:${key}`.slice(0, 200);
  const expired = sql`rate_limits.window_start <= now() - make_interval(secs => ${windowSeconds})`;
  const result = await db.execute<{ hits: number; retry_after: number }>(sql`
    insert into rate_limits (key, window_start, hits) values (${id}, now(), 1)
    on conflict (key) do update set
      hits = case when ${expired} then 1 else rate_limits.hits + 1 end,
      window_start = case when ${expired} then now() else rate_limits.window_start end
    returning hits, greatest(1, ceil(extract(epoch from (window_start + make_interval(secs => ${windowSeconds}) - now()))))::int as retry_after
  `);
  const row = result.rows[0];

  // Keep the table small without a cron job.
  if (Math.random() < 0.01) {
    void db.execute(sql`delete from rate_limits where window_start < now() - interval '1 day'`).catch(() => {});
  }
  return { ok: Number(row.hits) <= limit, retryAfter: Number(row.retry_after) };
}

export function tooManyRequests(retryAfter: number, asText = false): Response {
  const body = "Too many requests. Please slow down and try again shortly.";
  const init = { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } };
  return asText ? new Response(body, init) : Response.json({ error: body }, init);
}
