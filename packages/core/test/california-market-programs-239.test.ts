import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const california: BusinessProfile = {
  state: "CA",
  county: "Sacramento",
  city: "Sacramento",
  entityType: "llc",
};
const remote: BusinessProfile = {
  state: "NV",
  county: "Washoe",
  city: "Reno",
  entityType: "llc",
};
const profiles = [
  ["prewritten-software-retail", "digital-software-tax", "January 1, 2027", true],
  ["covered-battery-embedded-retail", "battery-embedded-fee", "election", true],
  ["covered-textile-producer", "textile-producer-stewardship", "Landbell", true],
  ["foreign-labor-contracting", "foreign-labor-contractor-registration", "July 1, 2027", false],
  ["lead-acid-battery-retail", "lead-acid-battery-fee", "distinct manufacturer battery fee", true],
  ["new-mattress-retail", "mattress-retailer-stewardship", "within 30 days of delivery", true],
  ["architectural-paint-retail", "paint-retailer-stewardship", "If you show the assessment separately", true],
  ["covered-carpet-retail", "carpet-retailer-stewardship", "list it separately", true],
  ["crv-beverage-offsite-retail", "beverage-dealer-redemption", "unserved convenience zone", false],
  ["new-tire-retail", "new-tire-retail-fee", "$1.75", true],
] as const;
const find = (p: BusinessProfile, id: string) =>
  evaluate(p).items.find((x) => x.ruleId === "state.duties" && x.id === `state.duties:CA:ca.${id}`);

describe("California program and market scope (batch 239)", () => {
  it.each(profiles)(
    "limits %s to its actual role and California connection",
    (activity, id, snippet, market) => {
      const p = { ...california, activities: [activity] };
      const item = find(p, id);
      expect(item).toMatchObject({ jurisdiction: "state", provenance: { checkedOn: "2026-12-15" } });
      expect(item?.description).toContain(snippet);
      expect(item?.url.some((url) => url.startsWith("https://"))).toBe(true);
      expect(localizeText(item!.description, es)).not.toBe(item!.description);
      expect(localizeText(item!.title, es)).not.toBe(item!.title);
      expect(find({ ...california, activities: ["retail"] }, id)).toBeUndefined();
      expect(find({ ...remote, activities: [activity] }, id)).toBeUndefined();
      expect(
        Boolean(
          find({ ...remote, activities: [activity], multistate: [{ state: "CA", salesUsd: 500 }] }, id),
        ),
      ).toBe(market);
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (e) => e.title === item!.title,
        ),
      ).toBe(false);
    },
  );

  it("does not confuse lead-acid battery and embedded battery retailer duties", () => {
    expect(
      find({ ...california, activities: ["covered-battery-embedded-retail"] }, "lead-acid-battery-fee"),
    ).toBeUndefined();
    expect(
      find({ ...california, activities: ["lead-acid-battery-retail"] }, "battery-embedded-fee"),
    ).toBeUndefined();
  });
});
