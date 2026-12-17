import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  ["Glendale", "Los Angeles", "Check Glendale's separate hotel worker minimum wage", "$28.50", "hotel"],
  [
    "Glendale",
    "Los Angeles",
    "Provide personal security devices to Glendale hotel workers",
    "at no cost",
    "hotel",
  ],
  ["Glendale", "Los Angeles", "Track Glendale hotel cleaning workload and premium pay", "3,500", "hotel"],
  [
    "Glendale",
    "Los Angeles",
    "Check Glendale hotel worker retention when control changes",
    "90 days",
    "transfer",
  ],
  ["Glendale", "Los Angeles", "Arrange certified Glendale hotel worker safety training", "120 days", "hotel"],
  [
    "Santa Monica",
    "Los Angeles",
    "Post a Santa Monica hotel change-of-control notice",
    "within five days",
    "transfer",
  ],
  [
    "Oakland",
    "Alameda",
    "Document consent before Oakland hotel workdays exceed ten hours",
    "30 days before consent",
    "hotel",
  ],
  ["Long Beach", "Los Angeles", "Track Long Beach hotel cleaning workload and premium pay", "4,000", "hotel"],
  [
    "West Hollywood",
    "Los Angeles",
    "Check West Hollywood hotel worker retention when control changes",
    "two months",
    "transfer",
  ],
  [
    "Los Angeles",
    "Los Angeles",
    "Check the LAX contractor living wage and health benefit supplement",
    "$32.65",
    "airport",
  ],
] as const;
const get = (p: BusinessProfile, t: string) => evaluate(p, { asOf: date }).items.find((x) => x.title === t);
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  employeeCount: 5,
  naics: "721110",
  inUnincorporatedArea: false,
});
describe("California hotel and airport worker checks (batch 164)", () => {
  it.each(rows)(
    "shows %s %s %s only under the correct locality and trigger",
    (city, county, title, detail, gate) => {
      const base = profile(city, county);
      const p: BusinessProfile =
        gate === "transfer"
          ? { ...base, activities: ["hotel-change-of-control"] }
          : gate === "airport"
            ? { ...base, naics: "722511", activities: ["lax-service-contract"] }
            : base;
      const i = get(p, title),
        d = i?.description ?? "";
      expect(i).toMatchObject({
        kind: "prompt",
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        cost: { basis: "free", amount: 0 },
      });
      expect(d).toContain(detail);
      expect(localizeText(d, es)).not.toBe(d);
      expect(localizeText(title, es)).not.toBe(title);
      expect(get({ ...p, employeeCount: 0 }, title)).toBeUndefined();
      expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(get({ ...base, naics: "445110" }, title)).toBeUndefined();
      if (gate !== "hotel") {
        expect(get({ ...p, activities: [] }, title)).toBeUndefined();
      }
      expect(buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
  it("keeps Santa Monica’s public notice and worker retention distinct", () => {
    const p = { ...profile("Santa Monica", "Los Angeles"), activities: ["hotel-change-of-control"] };
    expect(get(p, "Post a Santa Monica hotel change-of-control notice")?.description).toContain(
      "six months after reopening",
    );
    expect(
      get(p, "Check hotel worker retention after a Santa Monica ownership change")?.description,
    ).toContain("90 days");
  });
  it("does not mistake a Long Beach concession activity for a Los Angeles airport contract", () => {
    const p = {
      ...profile("Long Beach", "Los Angeles"),
      naics: "722511",
      activities: ["airport-concessionaire"],
    };
    expect(get(p, "Check the LAX contractor living wage and health benefit supplement")).toBeUndefined();
    expect(get(p, "Check Long Beach’s city-venue concessionaire wage")).toBeDefined();
  });
});
