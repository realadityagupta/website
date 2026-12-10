import * as Sentry from "@sentry/nextjs";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { polar, polarConfigured, polarErrorMessage } from "@/lib/polar/client";

/** "Manage billing": a short-lived Polar customer portal session for the signed-in user. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/auth/sign-in?next=/account", url));

  const back = new URL("/account", url);
  if (!polarConfigured()) {
    back.searchParams.set("notice", "billing-off");
    return NextResponse.redirect(back, 303);
  }
  try {
    const session = await polar().customerSessions.create({ external_customer_id: user.id, return_url: back.toString() });
    return NextResponse.redirect(session.customer_portal_url, 303);
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    back.searchParams.set(
      "notice",
      status === 404 || status === 422 ? "no-billing-history" : "billing-unavailable",
    );
    if (status !== 404 && status !== 422) {
      console.error("[billing-portal]", polarErrorMessage(error));
      Sentry.captureException(error, { tags: { flow: "billing-portal" } });
    }
    return NextResponse.redirect(back, 303);
  }
}
