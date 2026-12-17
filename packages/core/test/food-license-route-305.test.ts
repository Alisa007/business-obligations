import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const cases = [
  [
    "MI",
    "Oakland",
    "Troy",
    "Oakland County Health Division",
    "county",
    "https://www.oaklandcountymi.gov/community/health/public-health-services/environmental-health/food-safety",
  ],
  [
    "MI",
    "Wayne",
    "Dearborn",
    "Wayne County Environmental Health Section",
    "county",
    "https://www.waynecountymi.gov/Government/Departments/Health-Human-Veterans-Services/Public-Health/Environmental-Health/Food-Safety/Food-Service-Licensing",
  ],
  [
    "MI",
    "Wayne",
    "Detroit",
    "Detroit Health Department",
    "city",
    "https://detroitmi.gov/departments/detroit-health-department/programs-and-services/food-safety/opening-or-purchasing-new-restaurant",
  ],
  [
    "MI",
    "Macomb",
    "Sterling Heights",
    "Macomb County Health Department",
    "county",
    "https://www.macombgov.org/departments/health-department/environmental-health-services/food-safety-program/food-0",
  ],
  [
    "MI",
    "Kent",
    "Grand Rapids",
    "Kent County Health Department",
    "county",
    "https://www.kentcountymi.gov/618/Food-Safety-Services",
  ],
  [
    "MI",
    "Kalamazoo",
    "Kalamazoo",
    "Kalamazoo County Health and Community Services",
    "county",
    "https://www.kalcounty.gov/280/Plan-Review",
  ],
  [
    "NY",
    "Broome",
    "Binghamton",
    "Broome County Health Department",
    "county",
    "https://broomecountyny.gov/eh/food/",
  ],
  [
    "NY",
    "Seneca",
    "Waterloo",
    "Seneca County Health Department",
    "county",
    "https://senecacountyhealthny.gov/forms/DOH_3915_Appl_for_Permit_to_Operate-ADA.pdf",
  ],
  [
    "CA",
    "Alameda",
    "Alameda",
    "Alameda County Environmental Health Department",
    "county",
    "https://health.alamedacountyca.gov/unit/food-safety/",
  ],
] as const;
const profile = (state: BusinessProfile["state"], county: string, city: string): BusinessProfile => ({
  state,
  county,
  city,
  entityType: "llc",
  naics: "722511",
});
const genericPermit = (i: { title: string }) =>
  i.title === "Obtain food service establishment / health permit";
const berkeleyPermit = (i: { title: string }) =>
  i.title === "Use Berkeley’s city permit for a fixed food facility";
it.each(cases)(
  "uses the official %s %s food permit route for %s",
  (state, county, city, authority, jurisdiction, url) => {
    const p = profile(state, county, city);
    const formed = { ...p, isFormed: true };
    const result = evaluate(formed, { asOf });
    const items = result.items.filter(genericPermit);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ authority, jurisdiction });
    expect(items[0]?.url?.[0]).toBe(url);
    const i = items[0]!;
    const start = planLaunch(p, { startDate: asOf });
    expect(start.steps.find((s) => s.item.id === i.id)?.item.url?.[0]).toBe(url);
    expect(localize(result, es).items.find((x) => x.id === i.id)?.url?.[0]).toBe(url);
    expect(localizePlan(start, es).steps.find((s) => s.item.id === i.id)?.item.url?.[0]).toBe(url);
    expect(
      buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === i.id),
    ).toBe(false);
    expect(evaluate({ ...p, naics: "541611" }, { asOf }).items.some(genericPermit)).toBe(false);
  },
);
it("uses just Berkeley’s city food permit for fixed restaurants and does not make it an event permit", () => {
  const p = profile("CA", "Alameda County", "City of Berkeley");
  const result = evaluate({ ...p, isFormed: true }, { asOf });
  expect(result.items.some(genericPermit)).toBe(false);
  const matches = result.items.filter(berkeleyPermit);
  expect(matches).toHaveLength(1);
  const i = matches[0]!;
  expect(i).toMatchObject({
    authority: "Berkeley Environmental Health Division",
    jurisdiction: "city",
    frequency: "ongoing",
  });
  expect(i.url?.[0]).toContain("berkeleyca.gov");
  const start = planLaunch(p, { startDate: asOf });
  expect(start.steps.some((s) => s.item.id === i.id)).toBe(true);
  expect(localize(result, es).items.find((x) => x.id === i.id)?.title).not.toBe(i.title);
  expect(
    buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
      (e) => e.itemId === i.id,
    ),
  ).toBe(false);
  for (const q of [
    { ...p, inUnincorporatedArea: true },
    { ...p, county: "Contra Costa" },
    { ...p, naics: "722330" },
  ]) {
    const items = evaluate(q, { asOf }).items;
    expect(items.some(genericPermit)).toBe(true);
    expect(items.some(berkeleyPermit)).toBe(false);
  }
});
it("does not route a non-city Wayne profile or a mismatched county to Detroit", () => {
  const p = profile("MI", "Wayne", "Detroit");
  expect(evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.find(genericPermit)?.authority).toBe(
    "Wayne County Environmental Health Section",
  );
  expect(evaluate({ ...p, county: "Oakland" }, { asOf }).items.find(genericPermit)?.authority).toBe(
    "Oakland County Health Division",
  );
});
