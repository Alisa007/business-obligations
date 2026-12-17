import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCity } from "../src/data";

const fixtures = [
  ["Avalon", "Los Angeles"],
  ["Colfax", "Placer"],
  ["Corcoran", "Kings"],
  ["Kerman", "Fresno"],
  ["Marysville", "Yuba"],
  ["Mount Shasta", "Siskiyou"],
  ["South El Monte", "Los Angeles"],
  ["Vernon", "Los Angeles"],
  ["Winters", "Yolo"],
  ["Yountville", "Napa"],
] as const;
const p = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  entityType: "llc",
  city,
  county,
});
const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-11" }).items;

describe("California city licensing audit", () => {
  it.each(fixtures)("uses the verified city license instead of the generic prompt in %s", (city, county) => {
    expect(findCity("CA", city, county)?.status).toBe("rules");
    const items = plan(p(city, county));
    const lic = items.filter(
      (i) =>
        i.ruleId === "local.seeded-city" && i.obligationType === "business_license" && i.kind !== "prompt",
    );
    expect(lic).toHaveLength(1);
    expect(lic[0]?.kind).not.toBe("prompt");
    const updated = ["Avalon", "Corcoran", "Marysville", "Mount Shasta", "Winters", "Yountville"].includes(
      city,
    );
    expect((lic[0]?.provenance.checkedOn ?? "") >= (updated ? "2026-12-11" : "2026-12-10")).toBe(true);
    expect(items.some((i) => i.ruleId === "local.business-license" && i.jurisdiction === "city")).toBe(false);
    expect(
      plan({ ...p(city, county), inUnincorporatedArea: true }).some(
        (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
      ),
    ).toBe(false);
  });

  it("does not invent a Winters expiration date from the calendar year", () => {
    expect(
      buildCalendar(p("Winters", "Yolo"), { from: "2027-01-01", to: "2027-12-31" }).events.some((e) =>
        e.title.includes("Winters business license"),
      ),
    ).toBe(false);
  });
});
