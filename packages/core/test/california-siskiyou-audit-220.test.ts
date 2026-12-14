import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const p: BusinessProfile = {
  state: "CA",
  entityType: "llc",
  county: "Siskiyou",
  city: "McCloud",
  inUnincorporatedArea: true,
};
const local = (profile: BusinessProfile) =>
  evaluate(profile).items.filter((i) => i.ruleId === "local.seeded-county");
const lodging = (profile: BusinessProfile) =>
  local(profile).filter((i) => /Siskiyou.*(?:rental|lodging)|(?:rental|lodging).*Siskiyou/.test(i.title));

describe("Siskiyou County permit and lodging pathways", () => {
  it("includes six rental and tax steps without fabricating calendar dates", () => {
    const profile = { ...p, activities: ["short-term-rental"] as BusinessProfile["activities"] };
    const rows = lodging(profile);
    expect(rows).toHaveLength(6);
    for (const fragment of [
      "VR Activity Permit",
      "proof of compliance",
      "After tentative",
      "two months",
      "12%",
      "immediately when closing",
    ]) {
      expect(
        rows.some((i) => i.description.includes(fragment)),
        fragment,
      ).toBe(true);
    }
    expect(rows.every((i) => localizeText(i.description, es) !== i.description)).toBe(true);
    expect(lodging({ ...profile, city: "Yreka", inUnincorporatedArea: false })).toEqual([]);
    expect(lodging({ ...profile, naics: "721110", activities: ["lodging"] })).toHaveLength(2);
    expect(
      buildCalendar(profile, { from: "2026-12-14", to: "2027-12-14" }).events.some((e) =>
        rows.some((i) => i.id === e.itemId),
      ),
    ).toBe(false);
  });
  it.each([
    [{}, "County business license", "$76 annually"],
    [{ naics: "111110" }, "agricultural burn", "outside fire season"],
    [{ activities: ["food-truck"] }, "mobile food permit", "county inspection"],
    [{ activities: ["food-booth"] }, "temporary food permit", "14 days before event setup"],
  ] as const)("shows the verified source-specific path for %o", (input, title, description) => {
    const rows = local({ ...p, ...input } as BusinessProfile);
    const row = rows.find((i) => i.title.includes(title));
    expect(row?.description).toContain(description);
    expect(localizeText(row!.description, es)).not.toBe(row!.description);
  });
});
