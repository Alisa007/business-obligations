import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const current = "2026-12-16";
const cases = [
  ["Aston Township", "Aston Township Board of Health", "city", "astontownship.net"],
  ["Clifton Heights Boro", "Clifton Heights Borough", "city", "ecode360.com"],
  ["Lower Chichester Twp", "Lower Chichester Township", "city", "lowerchitwp.com"],
  ["Marple Township", "Marple Township", "city", "marpletwp.com"],
  ["Ridley Township", "Ridley Township Health Officer", "city", "www.ridleytwp.org"],
  ["Springfield Township", "Springfield Township Board of Health", "city", "www.springfielddelco.org"],
  ["Thornbury Township", "Thornbury Township Board of Health", "city", "ecode360.com"],
  ["Upper Chichester Township", "Upper Chichester Township Health Officer", "city", "www.upperchi.org"],
  ["Eddystone Borough", "Delaware County Health Department", "county", "www.delcopa.gov"],
  ["Middletown Township", "Middletown Township Health Department", "city", "middletowndelcopa.gov"],
] as const;

function profile(city: string): BusinessProfile {
  return {
    state: "PA",
    county: "Delaware County",
    city,
    inUnincorporatedArea: false,
    entityType: "llc",
    naics: "722511",
    activities: ["food-service"],
  };
}

const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";

it.each(cases)("uses the applicable local food permit route in %s", (city, authority, jurisdiction, host) => {
  const startup = profile(city);
  const formed = { ...startup, isFormed: true };
  const result = evaluate(formed, { asOf: current });
  const items = result.items.filter(permit);
  expect(items).toHaveLength(1);
  const item = items[0]!;
  expect(item).toMatchObject({ authority, jurisdiction });
  expect(new URL(item.url?.[0] ?? "").hostname).toBe(host);
  const plan = planLaunch(startup, { startDate: current });
  expect(plan.steps.find((s) => s.item.id === item.id)?.item.url).toEqual(item.url);
  const spanish = localize(result, es).items.find((i) => i.id === item.id);
  expect(spanish?.title).not.toBe(item.title);
  expect(spanish?.url).toEqual(item.url);
  expect(localizePlan(plan, es).steps.find((s) => s.item.id === item.id)?.item.title).toEqual(spanish?.title);
  expect(
    buildCalendar(formed, { from: current, to: "2028-01-01" }).events.some((i) => i.itemId === item.id),
  ).toBe(false);
  expect(evaluate({ ...formed, activities: [], naics: "541611" }, { asOf: current }).items.some(permit)).toBe(
    false,
  );
});

it.each([
  ["Eddystone Borough", "2026-09-30", "2026-10-01", "Eddystone Borough Board of Health"],
  ["Middletown Township", "2026-12-31", "2027-01-01", "Middletown Township Health Department"],
])("changes %s issuer on its documented transfer date", (city, before, after, authority) => {
  const p = profile(city);
  expect(evaluate(p, { asOf: before }).items.find(permit)?.authority).toBe(authority);
  expect(evaluate(p, { asOf: after }).items.find(permit)?.authority).toBe(
    "Delaware County Health Department",
  );
  expect(planLaunch(p, { startDate: after }).steps.find((s) => permit(s.item))?.item.authority).toBe(
    "Delaware County Health Department",
  );
});

it("does not route unresolved places, lookalikes or nearby boroughs to an unverified office", () => {
  const fallback = [
    profile("Media"),
    profile("Ridley Park Borough"),
    profile("Springfield Borough"),
    {
      ...profile("Springfield Township"),
      inUnincorporatedArea: true,
    },
    {
      ...profile("Thornbury Township"),
      county: "Chester County",
    },
  ];
  for (const p of fallback) {
    expect(evaluate(p, { asOf: current }).items.find(permit)?.authority).toMatch(
      /health department \(Pennsylvania\)$|Chester County Health Department/,
    );
  }
});
