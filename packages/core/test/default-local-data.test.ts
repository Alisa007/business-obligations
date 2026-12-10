import { describe, expect, it } from "vitest";
import { findCity, findCounty, planLaunch } from "../src";

describe("backward-compatible local data", () => {
  it("keeps the default engine's city and county lookups and startup plan without registration", () => {
    expect(findCity("MT", "Billings", "Yellowstone")?.items.map((item) => item.id)).toContain(
      "billings.business-license",
    );
    expect(findCounty("MT", "Yellowstone")?.items.some((item) => item.id.endsWith(".food-license"))).toBe(
      true,
    );
    const plan = planLaunch(
      {
        entityType: "llc",
        state: "MT",
        city: "Billings",
        county: "Yellowstone",
        activities: ["food_service"],
      },
      { startDate: "2026-12-09" },
    );
    expect(plan.steps.map((step) => step.item.ruleId)).toEqual(
      expect.arrayContaining(["local.seeded-city", "local.seeded-county"]),
    );
  });
});
