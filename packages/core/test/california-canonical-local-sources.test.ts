import { expect, it } from "vitest";
import { evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  ["Ione", "Amador", "Check Ione’s city building permit packet", "https://www.ione.ca.gov/media/1291#page=5"],
  [
    "Union City",
    "Alameda",
    "Obtain and renew a Union City business license",
    "https://www.unioncityca.gov/DocumentCenter/View/15052/3-Business-License-Tax-Schedule-eff-07-01-2026-v3-006-003",
  ],
  [
    "San Juan Capistrano",
    "Orange",
    "Obtain and renew a San Juan Capistrano business license",
    "https://ecode360.com/52052394",
  ],
] as const;

it.each(cases)(
  "keeps the official %s checklist source in English and Spanish",
  (city, county, title, url) => {
    const profile: BusinessProfile = {
      city,
      county,
      state: "CA",
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
      activities: ["remodeling"],
    };
    const plan = evaluate(profile, { asOf: "2026-12-21" });
    const item = plan.items.find((x) => x.title === title);
    expect(item?.url).toContain(url);
    expect(localize(plan, es).items.find((x) => x.id === item?.id)?.url).toContain(url);
  },
);

it.each([
  ["Dixon", "Solano", "https://www.cityofdixonca.gov/Permits"],
  ["Pinole", "Contra Costa", "https://www.pinole.gov/online-permitting-licensing-center/"],
] as const)("routes %s building applicants to the mandatory city portal", (city, county, url) => {
  const profile: BusinessProfile = {
    city,
    county,
    state: "CA",
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: false,
    activities: ["remodeling"],
  };
  const plan = evaluate(profile, { asOf: "2026-12-21" });
  const title = `Get a ${city} building permit before construction work`;
  const item = plan.items.find((x) => x.title === title);
  expect(item?.url).toContain(url);
  expect(localize(plan, es).items.find((x) => x.id === item?.id)?.url).toContain(url);
  expect(
    evaluate({ ...profile, activities: [] }, { asOf: "2026-12-21" }).items.some((x) => x.title === title),
  ).toBe(false);
});
