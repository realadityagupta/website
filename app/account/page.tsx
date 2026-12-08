import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ButtonLink } from "@/components/ui/button";
import { Accent } from "@/components/ui/section";
import { Avatar } from "@/components/ui/testimonial-card";
import { requireUser } from "@/lib/auth/user";

export const metadata: Metadata = {
  title: "Your Account",
  robots: { index: false },
};

async function AccountDetails() {
  const user = await requireUser();
  const initial = (user.name || user.email).charAt(0).toUpperCase();

  return (
    <>
      <div className="mt-6 flex items-center gap-4">
        {user.image ? (
          <Avatar src={user.image} name={user.name} size={56} />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-14 shrink-0 place-items-center rounded-full bg-mint-100 text-heading text-mint-900"
          >
            {initial}
          </span>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-heading">{user.name}</h1>
          <p className="truncate text-caption text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <div className="mt-8 space-y-3">
        <ButtonLink href="/#courses" className="w-full">
          Browse Courses
        </ButtonLink>
        <SignOutButton />
      </div>
    </>
  );
}

export default function AccountPage() {
  return (
    <AuthShell eyebrow="Your Account">
      <p className="mt-5 text-title">
        You&apos;re <Accent>Signed In</Accent>
      </p>
      <Suspense
        fallback={<div className="mt-6 h-14 animate-pulse rounded-full bg-muted" aria-busy="true" />}
      >
        <AccountDetails />
      </Suspense>
    </AuthShell>
  );
}
