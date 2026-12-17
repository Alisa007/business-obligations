import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  [
    "Santa Barbara",
    "Santa Barbara",
    "File Santa Barbara’s monthly city lodging tax return",
    "15th calendar day",
    "15",
    "all",
  ],
  [
    "Anaheim",
    "Orange",
    "Check Anaheim’s last city business day for lodging tax",
    "last city business day",
    null,
    "all",
  ],
  [
    "Riverside",
    "Riverside",
    "File Riverside’s city lodging tax return by the 15th",
    "no rent was collected",
    "15",
    "all",
  ],
  [
    "Newport Beach",
    "Orange",
    "Check Newport Beach’s quarterly lodging tax return or assigned period",
    "assigned a different reporting period",
    null,
    "all",
  ],
  [
    "Ontario",
    "San Bernardino",
    "File Ontario’s monthly city lodging tax return",
    "credited the next business day",
    "-1",
    "all",
  ],
  [
    "South Lake Tahoe",
    "El Dorado",
    "Check South Lake Tahoe’s hotel or vacation rental lodging tax cycle",
    "A postmark by itself does not count",
    null,
    "all",
  ],
  [
    "Modesto",
    "Stanislaus",
    "File Modesto’s city lodging tax return by the 20th",
    "postmark by the 20th",
    "20",
    "all",
  ],
  [
    "Sacramento",
    "Sacramento",
    "File Sacramento’s monthly hotel lodging tax return",
    "even if no tax is due",
    "-1",
    "hotel",
  ],
  [
    "Oceanside",
    "San Diego",
    "Check Oceanside’s selected monthly or quarterly lodging tax cycle",
    "zero-dollar quarterly return",
    null,
    "all",
  ],
  [
    "Irvine",
    "Orange",
    "Check Irvine’s monthly hotel lodging tax and delivery deadline",
    "requires receipt, not just a postmark",
    null,
    "hotel",
  ],
] as const;
const asOf = "2026-12-10";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  naics: "721110",
});
const lookup = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);

describe("California city lodging tax reporting", () => {
  it.each(cases)(
    "routes %s city lodging to the verified city filing",
    (city, county, title, detail, day, scope) => {
      const p = profile(city, county);
      const item = lookup(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: "lodging_tax",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(item?.description).toContain(detail);
      expect(lookup({ ...p, naics: "531110" }, title)).toBeUndefined();
      expect(lookup({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      const str = lookup({ ...p, naics: "531110", activities: ["short-term-rental"] }, title);
      if (scope === "all") {
        expect(str).toBeDefined();
      } else {
        expect(str).toBeUndefined();
      }
      const results = evaluate(p, { asOf }).items;
      expect(results.some((i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax")).toBe(
        false,
      );
      const events = buildCalendar(p, { from: "2027-02-01", to: "2027-02-28" }).events.filter(
        (e) => e.title === title,
      );
      if (day) {
        expect(events.map((e) => e.date)).toEqual(["2027-02-" + (day === "-1" ? "28" : day)]);
      } else {
        expect(item?.kind).toBe("prompt");
        expect(events).toEqual([]);
      }
    },
  );
});
