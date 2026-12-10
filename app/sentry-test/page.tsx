import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteHeader } from "@/components/landing/hero";
import { SentryTestPanel } from "@/components/site/sentry-test-panel";
import { Accent, Eyebrow } from "@/components/ui/section";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Sentry Test", robots: { index: false } };

/** Open during development; admins only in production. */
async function Gate() {
  if (process.env.NODE_ENV === "production") await requireAdmin();
  return <SentryTestPanel />;
}

export default function SentryTestPage() {
  return (
    <div className="field-page grain relative isolate flex flex-1 flex-col overflow-clip bg-no-repeat">
      <SiteHeader />
      <main className="frame flex-1 pt-12 pb-24 md:pt-20">
        <Eyebrow icon="activity" className="text-on-page-muted">Monitoring</Eyebrow>
        <h1 className="mt-5 text-title text-on-page">
          Test <Accent>Sentry</Accent>
        </h1>
        <p className="mt-5 max-w-2xl text-lead text-on-page-muted">
          Each button causes a real error. Within about 30 seconds it appears under Issues in your Sentry project
          &ldquo;meridian&rdquo;, with a message starting &ldquo;Sentry test error&rdquo;.
        </p>
        <Suspense fallback={<div className="mt-10 h-48 max-w-3xl animate-pulse rounded-[10px] bg-muted" aria-busy="true" />}>
          <Gate />
        </Suspense>
      </main>
    </div>
  );
}
