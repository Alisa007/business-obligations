import { describe, expect, it } from "vitest";
import { ACTIVITIES, canonicalActivity } from "../src/activities";
import type { Applicability } from "../src/types";
import { satisfies } from "../src/applicability";
import { resolveProfile } from "../src/engine";

describe("canonical activities", () => {
  it("lists every activity once, spelled with hyphens", () => {
    expect(ACTIVITIES.filter((a) => /[_\s]/.test(a))).toEqual([]);
    expect(new Set(ACTIVITIES).size).toBe(ACTIVITIES.length);
  });
  it("canonicalises either spelling", () => {
    expect(canonicalActivity("Food_Service")).toBe("food-service");
    expect(canonicalActivity("food-service")).toBe("food-service");
  });
  it("matches a condition whichever spelling the caller uses", () => {
    const base = { entityType: "llc", state: "CA", city: "Oakland", county: "Alameda" };
    const cond = { field: "activities", op: "in", value: ["food-truck"] } as Applicability;
    for (const a of ["food_truck", "food-truck"]) {
      expect(satisfies(cond, resolveProfile({ ...base, activities: [a] } as never))).toBe(true);
    }
  });
});
