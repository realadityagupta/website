import { describe, expect, it } from "vitest";
import { recommendPlan } from "@/lib/plan-finder";

const prices = { course: 2500, monthly: 5000, lifetime: 25000 };

describe("recommendPlan", () => {
  it("one course for a few weeks: buy the course", () => {
    const result = recommendPlan(1, 1, prices);
    expect(result.best).toBe("single");
    expect(result.costs).toEqual({ single: 2500, monthly: 5000, lifetime: 25000 });
    expect(result).toMatchObject({ versus: "monthly", savings: 2500 });
  });

  it("a few courses over a few weeks: one month of All-Access", () => {
    expect(recommendPlan(3, 1, prices)).toMatchObject({ best: "monthly", versus: "single", savings: 2500 });
  });

  it("many courses for a year or more: Lifetime", () => {
    const result = recommendPlan(6, 12, prices);
    expect(result.best).toBe("single"); // 6 x $25 = $150 still beats $250 at these prices
    expect(recommendPlan(6, 12, { ...prices, course: 5000 })).toMatchObject({ best: "lifetime", versus: "single", savings: 5000 });
  });

  it("a tie goes to the plan that includes more", () => {
    expect(recommendPlan(2, 1, prices)).toMatchObject({ best: "monthly", savings: 0 });
    expect(recommendPlan(1, 5, { course: 25000, monthly: 5000, lifetime: 25000 })).toMatchObject({ best: "lifetime", savings: 0 });
  });
});
