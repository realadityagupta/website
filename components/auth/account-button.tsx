"use client";

import { ButtonLink } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

/** Header entry point: Sign In when signed out, Account when signed in. */
export function AccountButton() {
  const { data, isPending } = authClient.useSession();

  // Same width while loading, so the header doesn't jump.
  if (isPending) return <span aria-hidden="true" className="block h-9 w-24" />;

  return data?.user ? (
    <ButtonLink href="/account" prefetch={false} size="sm" variant="outline" className="border-current/25">
      Account
    </ButtonLink>
  ) : (
    <ButtonLink href="/auth/sign-in" size="sm">
      Sign In
    </ButtonLink>
  );
}
