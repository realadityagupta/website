import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { PurchaseStatus } from "@/components/payments/purchase-status";
import { Accent } from "@/components/ui/section";

export const metadata: Metadata = { title: "Confirming Your Purchase", robots: { index: false } };

/**
 * Polar sends buyers here after paying. Access is granted only by the webhook,
 * so this page waits for it rather than trusting the redirect.
 */
export default function CheckoutSuccessPage() {
  return (
    <AuthShell icon="check" eyebrow="Thank You">
      <h1 className="mt-5 text-title">
        Payment <Accent>Received</Accent>
      </h1>
      <Suspense>
        <PurchaseStatus />
      </Suspense>
    </AuthShell>
  );
}
