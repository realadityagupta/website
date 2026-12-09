"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";

type Status = { status: "pending" | "complete" | "failed" | "unknown" | "signed-out"; href?: string };

const POLL_MS = 2000;
const GIVE_UP_MS = 90_000;

/** Polls until the webhook has granted access, then offers the way in. */
export function PurchaseStatus() {
  const checkoutId = useSearchParams().get("checkout_id");
  const [state, setState] = useState<Status>({ status: checkoutId ? "pending" : "unknown" });
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!checkoutId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const poll = async () => {
      try {
        const response = await fetch(`/api/checkout/status?checkout_id=${encodeURIComponent(checkoutId)}`, { cache: "no-store" });
        const body = (await response.json()) as Status;
        if (stopped) return;
        if (body.status !== "pending") return setState(body);
      } catch {
        // Network blip: keep polling.
      }
      if (stopped) return;
      if (Date.now() - started > GIVE_UP_MS) return setSlow(true);
      timer = setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [checkoutId]);

  if (state.status === "complete") {
    return (
      <div role="status" className="mt-4">
        <p className="text-body text-muted-foreground">You&apos;re all set. Your access is ready.</p>
        <ButtonLink href={state.href ?? "/account"} className="mt-6 w-full">
          Start Learning
        </ButtonLink>
      </div>
    );
  }
  if (state.status === "failed") {
    return (
      <div role="alert" className="mt-4">
        <p className="text-body text-muted-foreground">That checkout didn&apos;t complete, so you haven&apos;t been charged.</p>
        <ButtonLink href="/#licenses" variant="outline" className="mt-6 w-full">
          Back to Pricing
        </ButtonLink>
      </div>
    );
  }
  if (state.status === "signed-out") {
    return (
      <div className="mt-4">
        <p className="text-body text-muted-foreground">Sign in to see your purchase. Your payment is safe either way.</p>
        <ButtonLink href="/auth/sign-in?next=/account" className="mt-6 w-full">
          Sign In
        </ButtonLink>
      </div>
    );
  }
  if (state.status !== "pending") {
    return (
      <div className="mt-4">
        <p className="text-body text-muted-foreground">We couldn&apos;t find that checkout. If you were charged, your access appears on your account shortly.</p>
        <ButtonLink href="/account" variant="outline" className="mt-6 w-full">
          Go to My Account
        </ButtonLink>
      </div>
    );
  }
  return (
    <div role="status" aria-live="polite" className="mt-4">
      <p className="text-body text-muted-foreground">
        {slow
          ? "This is taking longer than usual. Your payment is safe; access will appear on your account as soon as it's confirmed."
          : "Confirming your purchase. This usually takes a few seconds."}
      </p>
      {slow ? (
        <ButtonLink href="/account" variant="outline" className="mt-6 w-full">
          Go to My Account
        </ButtonLink>
      ) : (
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-signal" />
        </div>
      )}
    </div>
  );
}
