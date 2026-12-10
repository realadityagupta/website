"use client";

import {
  ArrowRight,
  BookCopy,
  BookOpen,
  Box,
  CalendarDays,
  CalendarOff,
  CalendarRange,
  CircleCheck,
  CirclePlay,
  CodeXml,
  History,
  Info,
  Infinity as InfinityIcon,
  LayoutGrid,
  LibraryBig,
  NotebookText,
  RefreshCw,
  Sparkles,
  TrendingDown,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Reveal, Spotlight } from "@/components/ui/motion";
import { Accent, Mark } from "@/components/ui/section";
import { courseAnswers, durationAnswers, recommendPlan, type PlanId, type PlanPrices } from "@/lib/plan-finder";
import { cn } from "@/lib/utils";

type Fact = { icon: LucideIcon; text: string };
const plans: Record<PlanId, { name: string; href: string; cta: string; icon: LucideIcon; facts: [Fact, Fact, Fact] }> = {
  single: {
    name: "Single Course",
    href: "#courses",
    cta: "Choose a Course",
    icon: Box,
    facts: [
      { icon: BookOpen, text: "The course you pick, complete" },
      { icon: CalendarOff, text: "No renewals" },
      { icon: InfinityIcon, text: "Yours to keep, no expiry" },
    ],
  },
  monthly: {
    name: "All-Access",
    href: "/checkout?kind=monthly",
    cta: "Get All-Access",
    icon: LayoutGrid,
    facts: [
      { icon: LibraryBig, text: "Every course, plus new releases" },
      { icon: RefreshCw, text: "Renews monthly, cancel any time" },
      { icon: CalendarRange, text: "Access runs to the end of the paid month" },
    ],
  },
  lifetime: {
    name: "Lifetime",
    href: "/checkout?kind=lifetime",
    cta: "Get Lifetime",
    icon: InfinityIcon,
    facts: [
      { icon: LibraryBig, text: "Every course, plus new releases" },
      { icon: CalendarOff, text: "One payment, no renewals" },
      { icon: InfinityIcon, text: "Yours to keep, no expiry" },
    ],
  },
};

/** An icon for each answer tile. */
const answerIcons: Record<string, LucideIcon> = {
  one: BookOpen,
  few: BookCopy,
  many: LibraryBig,
  weeks: CalendarDays,
  months: CalendarRange,
  year: InfinityIcon,
};

const order: PlanId[] = ["single", "monthly", "lifetime"];

// Only what every plan really includes (no downloads: the product has none).
const includes: { label: string; icon: LucideIcon }[] = [
  { label: "Video lessons", icon: CirclePlay },
  { label: "Written notes", icon: NotebookText },
  { label: "Readable code", icon: CodeXml },
  { label: "AI summaries", icon: Sparkles },
  { label: "Saved progress", icon: History },
  { label: "Free updates", icon: RefreshCw },
];

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { maximumFractionDigits: cents % 100 ? 2 : 0, minimumFractionDigits: cents % 100 ? 2 : 0 })}`;

/** Counts from the previous value to the new one, so changed answers feel live. */
function useCountUp(target: number, duration = 600) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || origin === target) {
      from.current = target;
      setValue(target);
      return;
    }
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      setValue(Math.round(origin + (target - origin) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    });
    return () => {
      from.current = target;
      cancelAnimationFrame(frame);
    };
  }, [target, duration]);
  return value;
}

function Choice<T extends string>({
  step,
  legend,
  options,
  value,
  onChange,
}: {
  step: number;
  legend: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  // A unique group name per picker: while the page streams, a placeholder and the
  // personal copy can both be in the DOM, and radios sharing a name would uncheck each other.
  const name = useId();
  return (
    <fieldset>
      <legend className="flex items-center gap-3 text-caption font-medium">
        <span aria-hidden="true" className="grid size-6 place-items-center rounded-full border border-line font-mono text-micro text-signal">
          {step}
        </span>
        {legend}
      </legend>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {options.map((option) => {
          const Icon = answerIcons[option.id];
          return (
            // Styled from the input's real checked state, so the class never differs between server and client.
            <label
              key={option.id}
              className="group/tile relative flex cursor-pointer flex-col gap-3 rounded-xl border border-border bg-card/60 p-3.5 text-caption text-muted-foreground backdrop-blur-md transition-[border-color,background-color,color,box-shadow,transform] duration-300 ease-soft hover:-translate-y-0.5 hover:border-line hover:text-foreground has-checked:border-signal has-checked:bg-signal/10 has-checked:text-foreground has-checked:shadow-[0_0_0_3px_color-mix(in_oklab,var(--signal)_18%,transparent),0_12px_28px_-14px_var(--node-glow)] has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input type="radio" name={name} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} className="sr-only" />
              {Icon && <Icon aria-hidden="true" strokeWidth={1.5} className="size-5 text-muted-foreground transition-colors group-has-checked/tile:text-signal" />}
              <span className="font-medium">{option.label}</span>
              <CircleCheck
                aria-hidden="true"
                strokeWidth={2}
                className="absolute top-2.5 right-2.5 size-4 scale-50 text-signal opacity-0 transition-[opacity,transform] duration-300 ease-soft group-has-checked/tile:scale-100 group-has-checked/tile:opacity-100"
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function CostBar({ plan, cost, max, best }: { plan: PlanId; cost: number; max: number; best: boolean }) {
  const shown = useCountUp(cost);
  return (
    <li className="grid grid-cols-[6.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-caption">
      <span className={cn("flex items-center gap-1.5", best ? "font-medium" : "text-muted-foreground")}>
        {plans[plan].name.replace(" Course", "")}
        {best && <CircleCheck aria-hidden="true" strokeWidth={2} className="size-3.5 text-signal" />}
      </span>
      <span className="h-2 overflow-hidden rounded-full bg-muted">
        <span
          className={cn(
            "block h-full rounded-full transition-[width,background-color] duration-700 ease-soft",
            best ? "bg-signal shadow-[0_0_12px_var(--node-glow)]" : "bg-line",
          )}
          style={{ width: `${Math.max(4, (cost / max) * 100)}%` }}
        />
      </span>
      <span className={cn("text-right tabular-nums", best ? "font-medium" : "text-muted-foreground")}>{money(shown)}</span>
    </li>
  );
}

/**
 * Answers "which plan should I buy?" with two questions and the visitor's own
 * numbers, from live prices. Replaces the old feature-by-feature table.
 */
export function PlanFinder({ prices, currentPlan }: { prices: PlanPrices; currentPlan: "Lifetime" | "All-Access" | null }) {
  const [courses, setCourses] = useState<(typeof courseAnswers)[number]["id"]>("few");
  const [duration, setDuration] = useState<(typeof durationAnswers)[number]["id"]>("months");
  const count = courseAnswers.find((answer) => answer.id === courses)!.count;
  const months = durationAnswers.find((answer) => answer.id === duration)!.months;
  const result = recommendPlan(count, months, prices);
  const best = plans[result.best];
  const max = Math.max(...Object.values(result.costs));
  const bestCost = useCountUp(result.costs[result.best]);

  return (
    <div className="mt-24">
      <div className="text-center">
        <p className="inline-flex items-center gap-3 font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">
          <Mark icon="target" />
          Find Your Plan
        </p>
        <h3 className="mt-4 text-title">
          Which Plan Fits <Accent>How You Learn?</Accent>
        </h3>
      </div>

      <div className="mt-10 grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <Reveal className="space-y-8">
          <Choice step={1} legend="How many courses do you want to take?" options={courseAnswers} value={courses} onChange={setCourses} />
          <Choice step={2} legend="How long will you keep learning?" options={durationAnswers} value={duration} onChange={setDuration} />
          <p className="flex max-w-[48ch] gap-2 text-caption text-muted-foreground">
            <Info aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-4 shrink-0" />
            Costs use today&apos;s prices: a typical course, All-Access by the month, and Lifetime once.
          </p>
        </Reveal>

        <Reveal delay={120}>
          <Spotlight className="rounded-2xl p-6 shadow-(--shadow-card-hover) md:p-8" aria-live="polite">
            {currentPlan ? (
              <div>
                <p className="text-micro font-medium text-signal uppercase">Your plan</p>
                <p className="mt-2 text-heading">You&apos;re on {currentPlan}</p>
                <p className="mt-2 text-caption text-muted-foreground">Every published course is already yours. Pick up where you left off.</p>
                <ButtonLink href="#courses" className="mt-6 w-full">
                  Go to My Courses
                </ButtonLink>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <span key={result.best} className="grid size-12 shrink-0 animate-pop place-items-center rounded-xl border border-border bg-background/40 text-signal shadow-(--shadow-card)">
                      <best.icon aria-hidden="true" strokeWidth={1.5} className="size-6" />
                    </span>
                    <div>
                      <p className="flex items-center gap-2 text-micro font-medium text-signal uppercase">
                        <span aria-hidden="true" className="relative flex size-2">
                          <span className="absolute inset-0 animate-node-pulse rounded-full bg-signal" />
                          <span className="relative size-2 rounded-full bg-signal" />
                        </span>
                        Recommended for you
                      </p>
                      <p key={result.best} className="mt-1.5 animate-rise text-heading">
                        {best.name}
                      </p>
                    </div>
                  </div>
                  <p className="text-[2.25rem] leading-none tracking-[-0.04em] tabular-nums">{money(bestCost)}</p>
                </div>

                <ul className="mt-6 space-y-3 border-t border-border pt-6" aria-label="What each plan would cost you">
                  {order.map((plan) => (
                    <CostBar key={plan} plan={plan} cost={result.costs[plan]} max={max} best={plan === result.best} />
                  ))}
                </ul>
                <p className="mt-5 flex items-center gap-2 rounded-lg bg-signal/10 px-3 py-2 text-caption">
                  <TrendingDown aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-signal" />
                  <span>
                    {result.savings > 0 ? (
                      <>
                        You save <strong className="font-medium">{money(result.savings)}</strong> vs {plans[result.versus].name} for what you told us.
                      </>
                    ) : (
                      `Costs the same as ${plans[result.versus].name}, and includes more.`
                    )}
                  </span>
                </p>

                <ul key={result.best} className="mt-6 grid gap-2.5 text-caption">
                  {best.facts.map((fact, index) => (
                    <li key={fact.text} style={{ animationDelay: `${index * 70}ms` }} className="flex animate-rise items-center gap-2.5">
                      <fact.icon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-signal" />
                      {fact.text}
                    </li>
                  ))}
                </ul>
                <ButtonLink href={best.href} className="group/cta mt-7 w-full gap-1.5">
                  {best.cta}
                  <ArrowRight aria-hidden="true" strokeWidth={1.75} className="size-4 transition-transform duration-300 group-hover/cta:translate-x-1" />
                </ButtonLink>
              </>
            )}
          </Spotlight>
        </Reveal>
      </div>

      <div className="mt-16">
        <p className="text-center font-mono text-micro tracking-[0.18em] text-muted-foreground uppercase">Every plan includes</p>
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {includes.map((item, index) => (
            <li key={item.label}>
              <Reveal delay={index * 60} className="flex flex-col items-center gap-3 text-center text-caption text-muted-foreground">
                <span className="grid size-12 place-items-center rounded-xl border border-border bg-background/40 text-signal shadow-(--shadow-card)">
                  <item.icon aria-hidden="true" strokeWidth={1.5} className="size-6" />
                </span>
                {item.label}
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
