"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/admin";
import { CATALOG_TAG } from "@/modules/courses/public-queries";
import type { FormState } from "@/modules/courses/validation";
import { syncPlan } from "@/modules/payments/sync";

const priceSchema = z.coerce
  .number({ error: "Enter a price in dollars." })
  .min(1, "Plans need a price of at least $1.")
  .max(100_000, "That price looks too high.");

/**
 * Saves a plan price and pushes it to Polar. Plan.md, assumption 9: a new
 * price applies to new purchases only; existing subscribers keep theirs.
 */
async function updatePlanPriceImpl(kind: "MONTHLY" | "LIFETIME", _state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const price = priceSchema.safeParse(formData.get("price"));
  if (!price.success) return { errors: { price: price.error.issues[0].message } };

  await db.update(plans).set({ priceCents: Math.round(price.data * 100) }).where(eq(plans.kind, kind));
  const sync = await syncPlan(kind);
  updateTag(CATALOG_TAG);
  refresh();
  return sync.ok ? { ok: true, message: "Saved and synced with Polar." } : { ok: true, message: `Saved, but Polar wasn't updated: ${sync.error}` };
}

/** updatePlanPrice, traced in Sentry: its timing, and errors named after the action. */
export async function updatePlanPrice(kind: "MONTHLY" | "LIFETIME", state: FormState, formData: FormData): Promise<FormState> {
  return Sentry.withServerActionInstrumentation("updatePlanPrice", { headers: await headers() }, () => updatePlanPriceImpl(kind, state, formData));
}
