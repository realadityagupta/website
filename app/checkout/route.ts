import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { startCheckout } from "@/modules/payments/checkout";

/**
 * Entry point for every Buy button: /checkout?kind=course&course=<slug>,
 * /checkout?kind=monthly or /checkout?kind=lifetime. Signed-out visitors go to
 * sign-in and come back here, then on to Polar's hosted checkout.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const kind = url.searchParams.get("kind");
  const courseSlug = url.searchParams.get("course") ?? undefined;
  if (kind !== "course" && kind !== "monthly" && kind !== "lifetime") {
    return NextResponse.redirect(new URL("/#licenses", url));
  }

  const user = await getCurrentUser();
  if (!user) {
    const signIn = new URL("/auth/sign-in", url);
    signIn.searchParams.set("next", `${url.pathname}${url.search}`);
    return NextResponse.redirect(signIn);
  }

  const limit = await rateLimit("checkout", await clientKey(user.id), 10, 60);
  if (!limit.ok) return notice(url, "/account", "Too many checkout attempts. Please wait a minute and try again.");

  const outcome = await startCheckout(user, { kind, courseSlug }, url.origin);
  if (outcome.type === "redirect") return NextResponse.redirect(outcome.url, 303);
  return notice(url, outcome.back, outcome.message);
}

/** Back to a page with a message the page shows in a banner. */
function notice(base: URL, path: string, message: string) {
  const target = new URL(path, base);
  target.searchParams.set("notice", message);
  return NextResponse.redirect(target, 303);
}
