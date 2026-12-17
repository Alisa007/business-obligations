import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const base: BusinessProfile = {
  state: "CA",
  city: "Sacramento",
  county: "Sacramento",
  entityType: "llc",
  naics: "238220",
  industry: "construction",
};
const cases = [
  [
    "Send DAS 140 for a covered California public works award",
    "public-works-apprenticeable-craft",
    "within 10 days",
    "filing",
  ],
  [
    "Request apprentice dispatch for covered public works",
    "public-works-apprenticeable-craft",
    "at least three business days",
    "filing",
  ],
  [
    "Pay applicable public works apprenticeship training contributions",
    "public-works-apprenticeable-craft",
    "15th of the following month",
    "payment",
  ],
  [
    "Check California public works prevailing wages separately from registration",
    "public-works",
    "over $1,000",
    "payment",
  ],
  ["Check CSLB classification C-49: Tree and Palm Contractor", "", "Incidental pruning", "license"],
  [
    "Put the CSLB license number on covered contractor advertising",
    "contractor-advertising",
    "digital listings",
    "recordkeeping",
  ],
  [
    "Mark covered California contractor vehicles with license information",
    "contractor-commercial-vehicle",
    "72-point",
    "recordkeeping",
  ],
  [
    "Give the correct California home improvement cancellation notice",
    "home-improvement-contract",
    "seven-business-day",
    "recordkeeping",
  ],
  [
    "Serve the California preliminary notice for private work when required",
    "private-project-subcontractor",
    "20 days after first",
    "filing",
  ],
  [
    "Check the California private-work lien recording window",
    "unpaid-private-construction-lien",
    "60 days after the notice is recorded",
    "filing",
  ],
] as const;
const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((i) => i.title === title);
describe("California contractor practices and public works (batch 158)", () => {
  it.each(cases)("returns the correctly scoped state prompt: %s", (title, activity, detail, category) => {
    const p: BusinessProfile = activity
      ? { ...base, activities: [activity] }
      : { ...base, naics: "561730", industry: undefined };
    const i = item(p, title);
    expect(i).toMatchObject({
      kind: "prompt",
      jurisdiction: "state",
      category,
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
    });
    expect(i?.description).toContain(detail);
    expect(i?.due).toBeUndefined();
    expect(localizeText(i?.title ?? "", es)).not.toBe(title);
    expect(localizeText(i?.description ?? "", es)).not.toBe(i?.description);
    expect(item(base, title)).toBeUndefined();
    expect(item({ ...p, state: "NV", city: "Reno", county: "Washoe" }, title)).toBeUndefined();
    expect(
      buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
    ).toBe(false);
  });
  it("separates public-works notice, dispatch, contributions and wage from registration", () => {
    const p = { ...base, activities: ["public-works"] };
    const all = evaluate(p, { asOf: date }).items;
    const titles = [
      "Send DAS 140 for a covered California public works award",
      "Request apprentice dispatch for covered public works",
      "Pay applicable public works apprenticeship training contributions",
      "Check California public works prevailing wages separately from registration",
      "Check California DIR public works contractor registration",
      "Submit certified payroll for covered California public works",
    ];
    for (const title of titles) {
      expect(all.filter((i) => i.title === title)).toHaveLength(1);
    }
  });
  it("keeps private lien and public works flows separate", () => {
    const p = { ...base, activities: ["private-project-subcontractor"] };
    expect(item(p, "Serve the California preliminary notice for private work when required")).toBeDefined();
    expect(item(p, "Check the California private-work lien recording window")).toBeUndefined();
    expect(item(p, "Send DAS 140 for a covered California public works award")).toBeUndefined();
  });
});
