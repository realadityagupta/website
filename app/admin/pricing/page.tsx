import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/admin/page-header";
import { PageSkeleton } from "@/components/admin/page-skeleton";
import { PlanForm } from "@/components/admin/plan-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/field";
import { Accent } from "@/components/ui/section";
import { db } from "@/db/client";
import { plans } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/admin";
import { polarConfigured, polarEnvironment } from "@/lib/polar/client";
import { updatePlanPrice } from "@/modules/payments/admin-actions";

export const metadata: Metadata = { title: "Pricing" };

async function PricingContent() {
  await requireAdmin();
  const rows = await db.select().from(plans);
  const configured = polarConfigured();

  return (
    <>
      <PageHeader icon="tag"
        eyebrow="Pricing"
        title={
          <>
            Plans and <Accent>Polar</Accent>
          </>
        }
        description="All-Access and Lifetime unlock every course. Single-course prices are set on each course."
      />
      {!configured ? (
        <Card className="mb-6 border-signal/40">
          <p className="text-caption font-medium">Polar isn&apos;t connected</p>
          <p className="mt-1 text-caption text-muted-foreground">
            Add POLAR_ACCESS_TOKEN and POLAR_WEBHOOK_SECRET to .env.local. Prices still save here, and sync once Polar is connected.
          </p>
        </Card>
      ) : (
        <p className="mb-6 text-caption text-muted-foreground">
          Connected to Polar <strong className="text-foreground">{polarEnvironment()}</strong>.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        {(["MONTHLY", "LIFETIME"] as const).map((kind) => {
          const plan = rows.find((row) => row.kind === kind);
          if (!plan) return null;
          return (
            <Card key={kind}>
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-heading">{plan.name}</h2>
                <Badge tone={plan.polarSyncStatus === "SYNCED" ? "signal" : plan.polarSyncStatus === "FAILED" ? "outline" : "muted"}>
                  {plan.polarSyncStatus === "SYNCED" ? "Synced" : plan.polarSyncStatus === "FAILED" ? "Sync failed" : "Not synced"}
                </Badge>
              </div>
              {plan.polarSyncError && <p className="mb-4 break-words text-micro text-destructive">{plan.polarSyncError}</p>}
              <PlanForm action={updatePlanPrice.bind(null, kind)} priceCents={plan.priceCents} suffix={kind === "MONTHLY" ? "per month" : "one payment"} />
            </Card>
          );
        })}
      </div>
    </>
  );
}

export default function AdminPricingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PricingContent />
    </Suspense>
  );
}
