import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { courses, plans } from "@/db/schema";
import { polar, polarConfigured, polarErrorMessage } from "@/lib/polar/client";

// Pushes prices to Polar (Plan.md: prices are edited in the admin, pushed to
// Polar, and stored locally). A price change creates a new Polar price and
// drops the old one from the product; existing subscribers keep theirs.

type SyncResult = { ok: true } | { ok: false; error: string };

type PriceLike = { id: string; is_archived?: boolean; amount_type?: string; price_amount?: number };

function fixedPrice(cents: number) {
  return { amount_type: "fixed" as const, price_amount: cents, price_currency: "usd" as const };
}

/** The live fixed price on a product, matching the amount we asked for. */
function activePriceId(prices: PriceLike[], cents: number): string | null {
  const match = prices.find((price) => !price.is_archived && price.amount_type === "fixed" && price.price_amount === cents);
  return match?.id ?? prices.find((price) => !price.is_archived)?.id ?? null;
}

async function upsertProduct(input: {
  productId: string | null;
  priceId: string | null;
  syncedCents: number | null;
  cents: number;
  name: string;
  description: string | null;
  recurring: boolean;
  metadata: Record<string, string>;
}): Promise<{ productId: string; priceId: string | null }> {
  const client = polar();
  if (!input.productId) {
    const product = await client.products.create(
      input.recurring
        ? { name: input.name, description: input.description, recurring_interval: "month", prices: [fixedPrice(input.cents)], metadata: input.metadata }
        : { name: input.name, description: input.description, prices: [fixedPrice(input.cents)], metadata: input.metadata },
    );
    return { productId: product.id, priceId: activePriceId(product.prices as PriceLike[], input.cents) };
  }
  const priceChanged = input.syncedCents !== input.cents || !input.priceId;
  const product = await client.products.update(input.productId, {
    name: input.name,
    description: input.description,
    // Replacing the list archives the old price for new buyers only.
    prices: priceChanged ? [fixedPrice(input.cents)] : [{ id: input.priceId! }],
  });
  return { productId: product.id, priceId: activePriceId(product.prices as PriceLike[], input.cents) };
}

export async function syncCourseProduct(courseId: string): Promise<SyncResult> {
  const [course] = await db.select().from(courses).where(eq(courses.id, courseId));
  if (!course) return { ok: false, error: "Course not found." };

  if (course.priceCents === 0) {
    await db.update(courses).set({ polarSyncStatus: "NOT_REQUIRED", polarSyncError: null }).where(eq(courses.id, courseId));
    return { ok: true };
  }
  if (!polarConfigured()) {
    const error = "Polar isn't configured yet. Add POLAR_ACCESS_TOKEN to sell paid courses.";
    await db.update(courses).set({ polarSyncStatus: "FAILED", polarSyncError: error }).where(eq(courses.id, courseId));
    return { ok: false, error };
  }
  try {
    const { productId, priceId } = await upsertProduct({
      productId: course.polarProductId,
      priceId: course.polarPriceId,
      syncedCents: course.polarSyncedPriceCents,
      cents: course.priceCents,
      name: course.title,
      description: course.outcome || null,
      recurring: false,
      metadata: { courseId: course.id, kind: "course" },
    });
    await db
      .update(courses)
      .set({
        polarProductId: productId,
        polarPriceId: priceId,
        polarSyncedPriceCents: course.priceCents,
        polarSyncStatus: "SYNCED",
        polarSyncError: null,
        polarSyncedAt: new Date(),
      })
      .where(eq(courses.id, courseId));
    return { ok: true };
  } catch (error) {
    const message = polarErrorMessage(error);
    await db.update(courses).set({ polarSyncStatus: "FAILED", polarSyncError: message }).where(eq(courses.id, courseId));
    return { ok: false, error: message };
  }
}

export async function syncPlan(kind: "MONTHLY" | "LIFETIME"): Promise<SyncResult> {
  const [plan] = await db.select().from(plans).where(eq(plans.kind, kind));
  if (!plan) return { ok: false, error: "Plan not found." };
  if (!polarConfigured()) {
    const error = "Polar isn't configured yet. Add POLAR_ACCESS_TOKEN.";
    await db.update(plans).set({ polarSyncStatus: "FAILED", polarSyncError: error }).where(eq(plans.kind, kind));
    return { ok: false, error };
  }
  try {
    const { productId, priceId } = await upsertProduct({
      productId: plan.polarProductId,
      priceId: plan.polarPriceId,
      syncedCents: plan.polarSyncedPriceCents,
      cents: plan.priceCents,
      name: plan.name,
      description: kind === "MONTHLY" ? "Every published course, billed monthly." : "Every course, one payment.",
      recurring: kind === "MONTHLY",
      metadata: { kind: kind.toLowerCase() },
    });
    await db
      .update(plans)
      .set({
        polarProductId: productId,
        polarPriceId: priceId,
        polarSyncedPriceCents: plan.priceCents,
        polarSyncStatus: "SYNCED",
        polarSyncError: null,
        polarSyncedAt: new Date(),
      })
      .where(eq(plans.kind, kind));
    return { ok: true };
  } catch (error) {
    const message = polarErrorMessage(error);
    await db.update(plans).set({ polarSyncStatus: "FAILED", polarSyncError: message }).where(eq(plans.kind, kind));
    return { ok: false, error: message };
  }
}
