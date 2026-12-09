"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { Reveal, Spotlight } from "@/components/ui/motion";
import { Accent, SignalSquare } from "@/components/ui/section";
import { courseAnswers, durationAnswers, recommendPlan, type PlanId, type PlanPrices } from "@/lib/plan-finder";
import { cn } from "@/lib/utils";

const plans: Record<PlanId, { name: string; href: string; cta: string; facts: [string, string, string] }> = {
  single: {
    name: "Single Course",
    href: "#courses",
    cta: "Choose a Course",
    facts: ["The course you pick, complete", "No renewals", "Yours to keep, no expiry"],
  },
  monthly: {
    name: "All-Access",
    href: "/checkout?kind=monthly",
    cta: "Get All-Access",
    facts: ["Every course, plus new releases", "Renews monthly, cancel any time", "Access runs to the end of the paid month"],
  },
  lifetime: {
    name: "Lifetime",
    href: "/checkout?kind=lifetime",
    cta: "Get Lifetime",
    facts: ["Every course, plus new releases", "One payment, no renewals", "Yours to keep, no expiry"],
  },
};

const order: PlanId[] = ["single", "monthly", "lifetime"];

const includes: { label: string; icon: ReactNode }[] = [
  { label: "Video lessons", icon: <path d="M8 5.5v13l10-6.5z" /> },
  { label: "Written notes", icon: <path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5" /> },
  { label: "Readable code", icon: <path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" /> },
  { label: "Source files", icon: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" /> },
  { label: "Saved progress", icon: <path d="M12 4.5a7.5 7.5 0 1 0 7.5 7.5M12 8v4l2.5 2M19.5 4.5v4h-4" /> },
  { label: "Free updates", icon: <path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1M17.5 3.5v3.4h-3.4M6.5 20.5v-3.4h3.4" /> },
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
  legend,
  options,
  value,
  onChange,
}: {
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
      <legend className="text-caption font-medium">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          // Styled from the input's real checked state, so the class never differs between server and client.
          <label
            key={option.id}
            className="cursor-pointer rounded-full border border-border bg-card/60 px-4 py-2 text-caption text-muted-foreground transition-colors duration-300 ease-soft hover:border-line hover:text-foreground has-checked:border-signal has-checked:bg-signal has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input type="radio" name={name} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} className="sr-only" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CostBar({ plan, cost, max, best }: { plan: PlanId; cost: number; max: number; best: boolean }) {
  const shown = useCountUp(cost);
  return (
    <li className="grid grid-cols-[6.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-caption">
      <span className={cn(best ? "font-medium" : "text-muted-foreground")}>{plans[plan].name.replace(" Course", "")}</span>
      <span className="h-2 overflow-hidden rounded-full bg-muted">
        <span
          className={cn("block h-full rounded-full transition-[width] duration-700 ease-soft", best ? "bg-signal" : "bg-line")}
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
          <SignalSquare className="size-2" />
          Find Your Plan
        </p>
        <h3 className="mt-4 text-title">
          Which Plan Fits <Accent>How You Learn?</Accent>
        </h3>
      </div>

      <div className="mt-10 grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <Reveal className="space-y-8">
          <Choice legend="How many courses do you want to take?" options={courseAnswers} value={courses} onChange={setCourses} />
          <Choice legend="How long will you keep learning?" options={durationAnswers} value={duration} onChange={setDuration} />
          <p className="max-w-[44ch] text-caption text-muted-foreground">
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
                  <div>
                    <p className="text-micro font-medium text-signal uppercase">Recommended for you</p>
                    <p key={result.best} className="mt-2 animate-rise text-heading">
                      {best.name}
                    </p>
                  </div>
                  <p className="text-[2.25rem] leading-none tracking-[-0.04em] tabular-nums">{money(bestCost)}</p>
                </div>

                <ul className="mt-6 space-y-3 border-t border-border pt-6" aria-label="What each plan would cost you">
                  {order.map((plan) => (
                    <CostBar key={plan} plan={plan} cost={result.costs[plan]} max={max} best={plan === result.best} />
                  ))}
                </ul>
                <p className="mt-4 text-micro text-muted-foreground">
                  {result.savings > 0
                    ? `${money(result.savings)} less than ${plans[result.versus].name} for what you told us.`
                    : `Costs the same as ${plans[result.versus].name}, and includes more.`}
                </p>

                <ul className="mt-6 space-y-2 text-caption">
                  {best.facts.map((fact) => (
                    <li key={fact} className="flex items-center gap-2.5">
                      <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 shrink-0 fill-none stroke-signal stroke-[1.6]">
                        <path d="m2 6.5 2.6 2.5L10 3.2" />
                      </svg>
                      {fact}
                    </li>
                  ))}
                </ul>
                <ButtonLink href={best.href} className="mt-7 w-full gap-1.5">
                  {best.cta}
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-none stroke-current stroke-[1.6]">
                    <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" />
                  </svg>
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
                <IconChip>{item.icon}</IconChip>
                {item.label}
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
