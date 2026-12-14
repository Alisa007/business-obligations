import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const plan = (p: Partial<BusinessProfile>) =>
  evaluate({ city: "Carmichael", county: "Sacramento", state: "CA", entityType: "llc", ...p }).items;

describe("California source and short-term lodging pathways", () => {
  it.each([
    [{ naics: "445110", inUnincorporatedArea: true }, "WeightsMeasuresDevices.html"],
    [{ naics: "236220", inUnincorporatedArea: true }, "/applicants/applications.html"],
    [{ naics: "236220", inUnincorporatedArea: true }, "/building-permits-inspection.html"],
    [{ naics: "721110", activities: ["lodging"], inUnincorporatedArea: true }, "/tot/tot-return.pdf"],
    [
      { city: "Dixon", county: "Solano", activities: ["lodging"], inUnincorporatedArea: true },
      "/tax-collector/transient-occupancy-tax",
    ],
    [{ city: "Fresno", county: "Fresno", naics: "111110" }, "/programs/agricultural-burning"],
  ] as [Partial<BusinessProfile>, string][])("uses current official application sources", (p, tail) => {
    expect(plan(p).some((i) => i.url.some((url) => url.endsWith(tail)))).toBe(true);
  });
  it("preserves the San Mateo mobile permit prerequisites and explains the narrow cart exemption", () => {
    const i = plan({
      city: "Redwood City",
      county: "San Mateo",
      naics: "722330",
      activities: ["cmfo"],
    }).find((item) => item.title.includes("prior-plan exception"));
    expect(i?.description).toMatch(
      /5 × 5 ft.*whole uncooked produce.*On takeover, follow the new application and plan review.*HCD clearance/,
    );
    expect(localizeText(i?.description ?? "", es)).toContain("5 × 5 pies");
  });
  it.each([
    [
      "Marin",
      "San Quentin",
      ["short-term-rental-str", "get-transient-occupancy-tax-certificate"],
      ["menos de 30 días", "dentro de los 30 días"],
    ],
    ["Solano", "Dixon", ["development-programs/short-term-rental"], ["hasta 30 días"]],
  ] as const)(
    "keeps %s registration separate from returns and hotel activity",
    (county, city, ids, phrases) => {
      const p: BusinessProfile = {
        city,
        county,
        state: "CA",
        entityType: "llc",
        inUnincorporatedArea: true,
        activities: ["short-term-rental"],
      };
      const matches = (profile: Partial<BusinessProfile>) =>
        plan(profile).filter((i) => ids.some((id) => i.url.some((url) => url.endsWith(id))));
      const items = matches(p);
      expect(items).toHaveLength(ids.length);
      const esText = items.map((i) => localizeText(i.description, es)).join(" ");
      for (const phrase of phrases) {
        expect(esText).toContain(phrase);
      }
      expect(matches({ ...p, activities: ["lodging"] })).toHaveLength(0);
      expect(matches({ ...p, inUnincorporatedArea: false })).toHaveLength(0);
      const { events } = buildCalendar(p, { from: "2026-12-14", to: "2027-12-14" });
      expect(events.some((e) => items.some((i) => e.itemId === i.id))).toBe(false);
    },
  );
});
