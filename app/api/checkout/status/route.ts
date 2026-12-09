import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { courses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/user";
import { polar, polarConfigured } from "@/lib/polar/client";
import { getOwnedAccess } from "@/modules/payments/entitlements";

const json = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Polled by the success page. Access comes only from the webhook, so this
 * reports "pending" until the entitlement exists, then where to go next.
 */
export async function GET(request: Request) {
  const checkoutId = new URL(request.url).searchParams.get("checkout_id");
  const user = await getCurrentUser();
  if (!user) return json({ status: "signed-out" }, 401);
  if (!checkoutId || !polarConfigured()) return json({ status: "unknown" }, 400);

  let checkout;
  try {
    checkout = await polar().checkouts.get(checkoutId);
  } catch {
    return json({ status: "unknown" }, 404);
  }
  // Never reveal someone else's checkout.
  if (checkout.metadata?.userId !== user.id) return json({ status: "unknown" }, 404);
  if (checkout.status === "expired" || checkout.status === "failed") return json({ status: "failed" });

  const owned = await getOwnedAccess(user.id);
  const courseId = typeof checkout.metadata?.courseId === "string" ? checkout.metadata.courseId : null;
  // Check the thing bought, not just any access: a monthly subscriber buying
  // Lifetime already has allAccess before the Lifetime webhook lands.
  let granted = owned.allAccess;
  if (checkout.metadata?.kind === "lifetime") granted = owned.lifetime;
  else if (courseId) granted = owned.allAccess || owned.courseIds.has(courseId);
  if (!granted) return json({ status: "pending" });

  let href = "/account";
  if (courseId) {
    const [course] = await db.select({ slug: courses.slug }).from(courses).where(eq(courses.id, courseId));
    if (course) href = `/courses/${course.slug}`;
  }
  return json({ status: "complete", href });
}
