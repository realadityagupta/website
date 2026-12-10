import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { DeleteAccount } from "@/components/auth/delete-account";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ButtonLink } from "@/components/ui/button";
import { Accent, Mark } from "@/components/ui/section";
import { Avatar } from "@/components/ui/testimonial-card";
import { requireUser } from "@/lib/auth/user";
import { site } from "@/lib/site";
import { deleteMyAccount } from "@/modules/account/actions";
import { getAccessSummary, type AccessSummary } from "@/modules/payments/entitlements";

export const metadata: Metadata = {
  title: "Your Account",
  robots: { index: false },
};

async function AccountDetails() {
  const user = await requireUser();
  const initial = (user.name || user.email).charAt(0).toUpperCase();
  const access = await getAccessSummary(user.id);

  return (
    <>
      <div className="mt-6 flex items-center gap-3.5">
        {user.image ? (
          <Avatar src={user.image} name={user.name} size={48} />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-mint-100 text-lead text-mint-900"
          >
            {initial}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-lead font-medium">{user.name}</h1>
          <p className="truncate text-caption text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <p className="mt-6 flex items-center gap-2.5 rounded-full border border-border px-4 py-2.5 text-caption">
        <Mark icon="badge" />
        <span className="truncate">{accessLine(access)}</span>
      </p>

      <div className="mt-6 grid gap-3">
        <ButtonLink href="/#courses" className="w-full">
          {access.hasAnything ? "Go to My Courses" : "Browse Courses"}
        </ButtonLink>
        <div className={access.hasAnything ? "grid grid-cols-2 gap-3" : "grid"}>
          {access.hasAnything && (
            <ButtonLink href="/api/billing/portal" variant="outline" className="w-full">
              Manage Billing
            </ButtonLink>
          )}
          <SignOutButton />
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 border-t border-border pt-5 text-caption text-muted-foreground">
        <span>Leaving Meridian?</span>
        <DeleteAccount
          action={deleteMyAccount}
          renewingSubscription={renewing(access)}
          paymentRecordYears={site.legal.paymentRecordYears}
        />
      </div>
    </>
  );
}

/** An All-Access subscription that would still charge again: block deletion until it's cancelled. */
function renewing(access: AccessSummary): boolean {
  const sub = access.subscription;
  return Boolean(sub && !sub.cancelAtPeriodEnd && ["active", "trialing", "past_due"].includes(sub.status));
}

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });

/** One short line: the best thing this account has. Courses live in the catalog, not here. */
function accessLine(access: AccessSummary): string {
  if (access.lifetime) return "Lifetime: every course, no renewals";
  const sub = access.subscription;
  if (sub) {
    if (sub.cancelAtPeriodEnd && sub.endsAt) return `All-Access: ends ${dateFormat.format(sub.endsAt)}`;
    if (sub.status === "past_due") return "All-Access: payment retrying, access continues";
    return `All-Access: renews ${sub.currentPeriodEnd ? dateFormat.format(sub.currentPeriodEnd) : "monthly"}`;
  }
  const count = access.courses.length;
  return count > 0 ? `${count} ${count === 1 ? "course" : "courses"} in your library` : "No purchases yet";
}

export default function AccountPage() {
  return (
    <AuthShell icon="user" eyebrow="Your Account">
      <p className="mt-5 text-title">
        Welcome <Accent>Back</Accent>
      </p>
      <Suspense
        fallback={<div className="mt-6 h-48 animate-pulse rounded-[10px] bg-muted" aria-busy="true" />}
      >
        <AccountDetails />
      </Suspense>
    </AuthShell>
  );
}
