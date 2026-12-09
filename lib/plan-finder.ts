// Pure rules behind the landing page's "Find Your Plan" picker. Prices are in cents.

export type PlanId = "single" | "monthly" | "lifetime";

export const courseAnswers = [
  { id: "one", label: "1", count: 1 },
  { id: "few", label: "2–4", count: 3 },
  { id: "many", label: "5+", count: 6 },
] as const;

export const durationAnswers = [
  { id: "weeks", label: "A few weeks", months: 1 },
  { id: "months", label: "A few months", months: 4 },
  { id: "year", label: "A year or more", months: 12 },
] as const;

export type PlanPrices = { course: number; monthly: number; lifetime: number };

export type Recommendation = {
  best: PlanId;
  /** What each plan would cost for these answers. */
  costs: Record<PlanId, number>;
  /** How much the best plan saves against the next cheapest one. 0 on a tie. */
  savings: number;
  /** The plan the savings are measured against. */
  versus: PlanId;
};

// On equal cost, prefer the plan with more included (lifetime, then all-access).
const tieOrder: PlanId[] = ["lifetime", "monthly", "single"];

export function recommendPlan(courses: number, months: number, prices: PlanPrices): Recommendation {
  const costs: Record<PlanId, number> = {
    single: courses * prices.course,
    monthly: months * prices.monthly,
    lifetime: prices.lifetime,
  };
  const ranked = [...tieOrder].sort((a, b) => costs[a] - costs[b] || tieOrder.indexOf(a) - tieOrder.indexOf(b));
  const [best, versus] = ranked;
  return { best, costs, versus, savings: costs[versus] - costs[best] };
}
