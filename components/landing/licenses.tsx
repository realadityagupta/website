import {
  ArrowLeftRight,
  BadgePlus,
  CalendarCheck,
  CalendarOff,
  CirclePlay,
  CodeXml,
  History,
  Infinity as InfinityIcon,
  LibraryBig,
  MessageCircleQuestion,
  NotebookText,
  Receipt,
  RefreshCw,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Suspense } from "react";
import { GlassCoin } from "@/components/landing/glass-coin";
import { Spotlight } from "@/components/ui/motion";
import { ButtonLink } from "@/components/ui/button";
import { Accent, Mark, Section } from "@/components/ui/section";
import { licenses, purchaseAssurances } from "@/content/landing";
import { cn } from "@/lib/utils";
import { userDailyLimit } from "@/modules/ai/usage";
import { formatPrice } from "@/components/catalog/course-card";
import { PlanFinder } from "@/components/landing/plan-finder";
import type { PlanPrices } from "@/lib/plan-finder";
import { getPublicPlanPrices, getPublishedCourses } from "@/modules/courses/public-queries";
import { getViewerAccess } from "@/modules/payments/entitlements";

const icons = {
  single: <path d="M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  all: <path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" />,
  lifetime: (
    <path d="M12 12c-1.8-2.6-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.7-1.4 5.5-4Zm0 0c1.8 2.6 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.7 1.4-5.5 4Z" />
  ),
};

/** One Lucide line icon per plan feature (content/landing.ts `features[].icon`). */
const featureIcons: Record<string, LucideIcon> = {
  video: CirclePlay,
  notes: NotebookText,
  code: CodeXml,
  progress: History,
  summary: Sparkles,
  ask: MessageCircleQuestion,
  updates: RefreshCw,
  noExpiry: CalendarOff,
  library: LibraryBig,
  newCourse: BadgePlus,
  invoice: Receipt,
  cancel: CalendarCheck,
  forever: InfinityIcon,
  instant: Zap,
  swap: ArrowLeftRight,
};

/** "{aiLimit}" in a note becomes the live Ask AI allowance, e.g. "10/day". */
function featureNote(note: string | undefined): string | null {
  if (!note) return null;
  return note.replace("{aiLimit}", `${userDailyLimit()}/day`);
}


type PlanButtonProps = { id: string; href: string; cta: string; featured: boolean };

function PlanButton({ href, cta, featured }: PlanButtonProps) {
  return (
    <ButtonLink href={href} variant={featured ? "primary" : "outline"}>
      {cta}
    </ButtonLink>
  );
}

/** Signed-in visitors who already have a plan see where it lives, not another checkout. */
async function PersonalPlanButton(props: PlanButtonProps) {
  const owned = (await getViewerAccess())?.owned;
  if (owned?.lifetime && props.id !== "single") {
    return <PlanButton {...props} href="/account" cta={props.id === "lifetime" ? "You Have Lifetime" : "Included in Lifetime"} />;
  }
  if (owned?.allAccess && props.id === "monthly") {
    return <PlanButton {...props} href="/api/billing/portal" cta="Manage Subscription" />;
  }
  return <PlanButton {...props} />;
}

/** Dollars from the copy, such as "$250", as cents. */
const centsFrom = (label: string) => Math.round(Number(label.replace(/[^0-9.]/g, "")) * 100);

/** Live plan prices, and the median paid course as "a typical course". Falls back to the copy. */
function planFinderPrices(live: { monthly: number | null; lifetime: number | null }, coursePrices: number[]): PlanPrices {
  const fallback = (id: string) => centsFrom(licenses.find((license) => license.id === id)!.price);
  const paid = coursePrices.filter((price) => price > 0).sort((a, b) => a - b);
  const median = paid.length ? Math.round(paid[Math.floor(paid.length / 2)] * 100) : fallback("single");
  return { course: median, monthly: live.monthly ?? fallback("monthly"), lifetime: live.lifetime ?? fallback("lifetime") };
}

/** Signed-in plan holders see their plan in the finder rather than a pitch. */
async function PersonalPlanFinder({ prices }: { prices: PlanPrices }) {
  const owned = (await getViewerAccess())?.owned;
  const plan = owned?.lifetime ? "Lifetime" : owned?.allAccess ? "All-Access" : null;
  return <PlanFinder prices={prices} currentPlan={plan} />;
}

export async function Licenses() {
  // Plan prices are edited in the admin; fall back to the copy if the table is empty.
  const [live, published] = await Promise.all([getPublicPlanPrices(), getPublishedCourses()]);
  const finderPrices = planFinderPrices(live, published.map((course) => course.price));
  const priceFor = (id: string, fallback: string) => {
    const cents = id === "monthly" ? live.monthly : id === "lifetime" ? live.lifetime : null;
    return cents === null ? fallback : formatPrice(cents / 100);
  };
  return (
    <Section id="licenses" glow="center">
      <GlassCoin className="mx-auto w-40 md:w-48" />

      <div className="mt-2 flex items-center justify-center gap-4 font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">
        <span aria-hidden="true" className="h-px w-16 bg-linear-to-r from-transparent to-line md:w-32" />
        <Mark icon="tag" />
        Pricing
        <span aria-hidden="true" className="h-px w-16 bg-linear-to-l from-transparent to-line md:w-32" />
      </div>
      <h2 className="mt-5 text-center text-title">
        One Course, or <Accent>All of Them</Accent>
      </h2>
      <p className="mx-auto mt-4 max-w-[52ch] text-center text-lead text-muted-foreground">
        Every license includes the full lesson experience: video, written notes, readable code,
        downloads and saved progress. Choose how much of the catalog you want.
      </p>

      <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {licenses.map((license) => (
          <Spotlight
            key={license.id}
            surface={!license.featured}
            data-theme={license.featured ? "dark" : undefined}
            className={cn(
              "flex flex-col rounded-2xl p-6 text-foreground md:p-8",
              license.featured
                ? "field-corner-right border border-line shadow-(--shadow-card-hover) [--field-size:130%_95%] lg:-my-3 lg:py-11"
                : "bg-card/80 backdrop-blur-md",
            )}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-6 fill-none stroke-current stroke-[1.25]"
              strokeLinejoin="round"
            >
              {icons[license.icon as keyof typeof icons]}
            </svg>

            <h3 className="mt-6 text-heading">{license.name}</h3>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-display">{priceFor(license.id, license.price)}</span>
              {license.badge && (
                <span className="rounded-md bg-mint-100 px-2 py-1 text-micro font-medium text-mint-900">
                  {license.badge}
                </span>
              )}
            </div>
            <p className="mt-1 text-caption text-muted-foreground">{license.period}</p>

            <p className="mt-6 text-lead tracking-tight">{license.audience}</p>
            <p className="mt-5 text-caption font-medium">{license.intro}</p>

            <ul className="mt-4 mb-8 flex-1 space-y-3 text-caption text-muted-foreground">
              {license.features.map((feature) => {
                const Icon = featureIcons[feature.icon] ?? Sparkles;
                const note = featureNote("note" in feature ? feature.note : undefined);
                return (
                  <li key={feature.text} className="flex gap-3">
                    <Icon aria-hidden="true" strokeWidth={1.5} className="mt-px size-[1.125rem] shrink-0 text-signal" />
                    <span>
                      <span className="text-foreground/90">{feature.text}</span>
                      {note && <span className="whitespace-nowrap text-muted-foreground/80"> ({note})</span>}
                    </span>
                  </li>
                );
              })}
            </ul>

            <Suspense fallback={<PlanButton {...license} />}>
              <PersonalPlanButton {...license} />
            </Suspense>
          </Spotlight>
        ))}
      </div>

      <dl className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {purchaseAssurances.map((item) => (
          <div key={item.title} className="text-center">
            <dt className="text-caption font-medium">{item.title}</dt>
            <dd className="mt-1 text-caption text-muted-foreground">{item.text}</dd>
          </div>
        ))}
      </dl>

      <Suspense fallback={<PlanFinder prices={finderPrices} currentPlan={null} />}>
        <PersonalPlanFinder prices={finderPrices} />
      </Suspense>
    </Section>
  );
}
