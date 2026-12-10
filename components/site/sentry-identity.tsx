"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Tells the browser SDK who's signed in, so browser errors, replays and
 * feedback show the account ID and plan. The ID only: never name or email.
 * Renders nothing.
 */
export function SentryIdentity({ userId, plan }: { userId: string | null; plan: string }) {
  useEffect(() => {
    Sentry.setUser(userId ? { id: userId } : null);
    Sentry.setTag("plan", plan);
  }, [userId, plan]);
  return null;
}
