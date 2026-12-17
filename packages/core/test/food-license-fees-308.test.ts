import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-16";
const rows = [
  ["Eaton", "Charlotte", 795, 1328, "barryeatonhealth.org", "county"],
  ["Isabella", "Mount Pleasant", 410, 725, "cmdhd.org", "county"],
  ["Mason", "Ludington", 600, 600, "dhd10.org", "county"],
  ["Clinton", "St. Johns", undefined, undefined, "mmdhd.org", "county"],
  ["Ontonagon", "Ontonagon", 380, 680, "wupdhd.org", "county"],
  ["Shiawassee", "Owosso", 401, 932, "shiawasseechd.net", "county"],
  ["Tuscola", "Caro", 569, 653, "tchd.us", "county"],
  ["Kalamazoo", "Kalamazoo", 640, 640, "kalcounty.gov", "county"],
  ["Macomb", "Sterling Heights", 437, 763, "macombgov.org", "county"],
  ["Wayne", "Detroit", 498, 663, "detroitmi.gov", "city"],
] as const;
const profile = (county: string, city: string): BusinessProfile => ({
  state: "MI",
  county,
  city,
  entityType: "llc",
  naics: "722511",
});
const permit = (i: { title: string }) =>
  /^(Obtain (and renew )?.*food (?:service |establishment )?licen[cs]e|Obtain food service establishment \/ health permit)$/.test(
    i.title,
  );

it.each(rows)(
  "shows %s %s standard fixed restaurant fees from the actual licensor",
  (county, city, min, max, source, jurisdiction) => {
    for (const p of [profile(county, city), { ...profile(county, city), activities: ["food-service"] }]) {
      const formed = { ...p, isFormed: true };
      const result = evaluate(formed, { asOf });
      const items = result.items.filter(permit);
      expect(items).toHaveLength(1);
      const i = items[0]!;
      expect(i.jurisdiction).toBe(jurisdiction);
      expect(i.url?.[1]).toContain(source);
      expect(i.cost).toMatchObject(
        min === undefined
          ? { basis: "varies", currency: "USD" }
          : min === max
            ? { basis: "flat", currency: "USD", amount: min }
            : { basis: "varies", currency: "USD", min, max },
      );
      if (min === undefined) {
        expect(i.cost).not.toHaveProperty("min");
      }
      const step = planLaunch(p, { startDate: asOf }).steps.find((x) => permit(x.item));
      expect(step?.item.cost).toEqual(i.cost);
      expect(localize(result, es).items.find((x) => x.id === i.id)?.cost.note).toContain("fines de lucro");
      expect(
        localizePlan(planLaunch(p, { startDate: asOf }), es).steps.find((x) => x.item.id === step?.item.id)
          ?.item.url,
      ).toEqual(i.url);
      expect(
        buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === i.id),
      ).toBe(false);
    }
  },
);
it("does not carry explicitly expiring 2026 amounts into 2027", () => {
  for (const p of [profile("Shiawassee", "Owosso"), profile("Macomb", "Sterling Heights")]) {
    const actual = evaluate(
      { ...p, isFormed: true, activities: ["food-service"] },
      { asOf: "2027-01-01" },
    ).items.find(permit);
    expect(actual?.cost).toMatchObject({ basis: "varies" });
    expect(actual?.cost).not.toHaveProperty("min");
  }
});
it("does not route unincorporated or mismatched locations to Detroit’s fee schedule", () => {
  for (const p of [
    { ...profile("Wayne", "Detroit"), inUnincorporatedArea: true },
    profile("Oakland", "Detroit"),
    profile("Wayne", "Dearborn"),
  ]) {
    expect(
      evaluate(p, { asOf })
        .items.find(permit)
        ?.url?.some((u) => u.includes("/2026-2027-fee-schedule")),
    ).toBeFalsy();
  }
});
