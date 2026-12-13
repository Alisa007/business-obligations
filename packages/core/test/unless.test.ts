import { describe, expect, it } from "vitest";
import { evaluate } from "../src";
import { applicable } from "../src/rules/local";
import { resolveProfile } from "../src/engine";
import type { LocalItem } from "../src/data/types";

const oregon = {
  entityType: "llc",
  zip: "97201",
  city: "Portland",
  county: "Multnomah",
  employeeCount: 3,
} as const;
const registration = (profile: Parameters<typeof evaluate>[0]) =>
  evaluate(profile, { asOf: "2026-10-14" }).items.find((i) => i.id.endsWith("or.oregonsaves-registration"));

describe("unless: exemptions as conditions", () => {
  it("drops an item the business is exempt from and keeps it otherwise", () => {
    expect(registration(oregon)).toBeDefined();
    expect(registration({ ...oregon, hasQualifiedRetirementPlan: false })).toBeDefined();
    expect(registration({ ...oregon, hasQualifiedRetirementPlan: true })).toBeUndefined();
  });

  it("says on the item what would exempt the business", () => {
    expect(registration(oregon)?.unless).toEqual({
      field: "hasQualifiedRetirementPlan",
      op: "==",
      value: true,
    });
  });

  it("rejects an invalid unless condition by name", () => {
    const it = { id: "x", unless: { field: "noSuchField", op: "==", value: 1 } } as unknown as LocalItem;
    expect(() => applicable([it], resolveProfile(oregon))).toThrow(/Invalid unless on x/);
  });
});
