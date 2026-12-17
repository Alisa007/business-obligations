import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const cases = [
  ["PA", "Allegheny", "Pittsburgh", "Allegheny County Health Department", "county", "www.alleghenycounty.us"],
  ["PA", "Bucks", "Doylestown", "Bucks County Department of Health", "county", "www.buckscounty.gov"],
  ["PA", "Chester", "West Chester", "Chester County Health Department", "county", "www.chesco.org"],
  ["PA", "Erie", "Erie", "Erie County Department of Health", "county", "eriecountypa.gov"],
  [
    "PA",
    "Montgomery",
    "Norristown",
    "Montgomery County Office of Public Health",
    "county",
    "assets.montgomerycountypa.gov",
  ],
  [
    "PA",
    "Philadelphia",
    "Philadelphia",
    "Philadelphia Department of Licenses and Inspections",
    "city",
    "www.phila.gov",
  ],
  ["PA", "Lehigh", "Bethlehem", "Bethlehem Health Bureau", "city", "www.bethlehem-pa.gov"],
  ["PA", "Northampton", "Bethlehem City", "Bethlehem Health Bureau", "city", "www.bethlehem-pa.gov"],
  ["IA", "Jones", "Anamosa", "Linn County Public Health", "county", "www.linncountyiowa.gov"],
  [
    "IA",
    "Washington",
    "Washington",
    "Washington County Environmental Health",
    "county",
    "washingtoncounty.iowa.gov",
  ],
  [
    "IA",
    "Dubuque",
    "Dubuque",
    "Iowa Department of Inspections, Appeals, and Licensing",
    "state",
    "www.cityofdubuque.org",
  ],
  [
    "IA",
    "Dubuque",
    "Dyersville",
    "Iowa Department of Inspections, Appeals, and Licensing",
    "state",
    "dial.iowa.gov",
  ],
] as const;

function profile(state: string, county: string, city: string): BusinessProfile {
  return {
    state,
    county,
    city,
    inUnincorporatedArea: false,
    entityType: "llc",
    naics: "722511",
    activities: ["food-service"],
  };
}

const food = (i: { title: string }) =>
  /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
    i.title,
  );

it.each(cases)(
  "uses the official food-license path for %s %s / %s",
  (state, county, city, authority, jurisdiction, domain) => {
    const startup = profile(state, county, city);
    const formed = { ...startup, isFormed: true };
    const result = evaluate(formed, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item).toMatchObject({ authority, jurisdiction });
    expect(item.url?.[0]).toMatch(`https://${domain}/`);
    const plan = planLaunch(startup, { startDate: asOf });
    expect(plan.steps.find((s) => s.item.id === item.id)?.item.url).toEqual(item.url);
    const translated = localize(result, es).items.find((i) => i.id === item.id);
    expect(translated?.title).not.toBe(item.title);
    expect(translated?.url).toEqual(item.url);
    expect(localizePlan(plan, es).steps.find((s) => s.item.id === item.id)?.item.title).toBe(
      translated?.title,
    );
    expect(
      buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === item.id),
    ).toBe(false);
    expect(evaluate({ ...formed, activities: [], naics: "541611" }, { asOf }).items.some(food)).toBe(false);
  },
);

it("does not apply incorporated city sources to unincorporated lookalikes, or make Delaware County assumptions", () => {
  const items = (p: BusinessProfile) => evaluate({ ...p, isFormed: true }, { asOf }).items.filter(food);
  expect(
    items({ ...profile("IA", "Dubuque", "Dubuque"), inUnincorporatedArea: true }).flatMap((i) => i.url ?? []),
  ).not.toContain("https://www.cityofdubuque.org/174/Food-License-Safety-and-Inspection");
  for (const p of [
    profile("PA", "Northampton", "Bethlehem Township"),
    { ...profile("PA", "Lehigh", "Bethlehem"), inUnincorporatedArea: true },
  ]) {
    expect(items(p).some((i) => i.authority === "Bethlehem Health Bureau")).toBe(false);
  }
  expect(items(profile("PA", "Delaware", "Media"))[0]?.url).toEqual([
    "https://www.pa.gov/agencies/dos/programs/business",
  ]);
});
