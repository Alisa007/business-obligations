import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Laguna Beach",
    "Orange",
    "Check Laguna Beach’s short-term lodging zoning",
    "https://www.lagunabeachcity.net/government/departments/community-development/planning-zoning/current-projects/short-term-lodging",
    "Conditional Use Permit",
  ],
  [
    "Dana Point",
    "Orange",
    "Check Dana Point’s short-term rental permit category",
    "https://www.danapoint.org/Services/Permit-Center/Short-Term-Rentals",
    "waitlist",
  ],
  [
    "Huntington Beach",
    "Orange",
    "Check Huntington Beach’s hosted rental rules",
    "https://www.huntingtonbeachca.gov/Documents/Departments/Community%20Development/Short-Term%20Rentals/information%20regarding%20short-term%20rentals/STR-Regulations.pdf",
    "Zone 2",
  ],
  [
    "Newport Beach",
    "Orange",
    "Check Newport Beach’s short-term lodging permit availability",
    "https://newportbeachca.gov/government/departments/finance/revenue-division/applications-permits-and-forms",
    "not being issued",
  ],
  [
    "San Clemente",
    "Orange",
    "Choose San Clemente’s short-term lodging approval",
    "https://www.sanclemente.gov/288/Short-Term-Lodging-Units-STLU",
    "STAR permit",
  ],
  [
    "Oceanside",
    "San Diego",
    "Check Oceanside’s vacation rental location restrictions",
    "https://www.ci.oceanside.ca.us/government/financial-services/short-term-rentals",
    "outside the Coastal Zone",
  ],
  [
    "Carlsbad",
    "San Diego",
    "Check Carlsbad’s short-term vacation rental permit",
    "https://www.carlsbadca.gov/departments/community-development/short-term-vacation-rentals",
    "Master Plan",
  ],
  [
    "Encinitas",
    "San Diego",
    "Obtain Encinitas’ short-term rental permit",
    "https://www.encinitasca.gov/government/departments/applications-and-information/short-term-rental-permit-application",
    "30 days or less",
  ],
  [
    "Solana Beach",
    "San Diego",
    "Check Solana Beach’s vacation rental permit and stay length",
    "https://www.cityofsolanabeach.ca.gov/ar/node/1286",
    "7 to 30",
  ],
] as const;
const asOf = "2026-12-16";
const read = (p: BusinessProfile, title: string) =>
  evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);

it.each(cases)(
  "includes %s’s location-specific short-term rental guidance",
  (city, county, title, url, marker) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      activities: ["short-term-vacation-rental"],
    };
    const item = read(p, title);
    expect(item).toMatchObject({
      jurisdiction: "city",
      ruleId: "local.seeded-city",
      frequency: "per_event",
      url: expect.arrayContaining([url]),
      description: expect.stringContaining(marker),
    });
    if (!item?.description) {
      throw new Error("Missing local rental guidance");
    }
    expect(item.nextDue).toBeUndefined();
    expect(localizeText(item.title, es)).not.toBe(item.title);
    expect(localizeText(item.description, es)).not.toBe(item.description);
    expect(read({ ...p, activities: ["hotel"], naics: "721110" }, title)).toBeUndefined();
    expect(read({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  },
);

it("includes San Diego licensing for vacation-rental labels without changing existing triggers", () => {
  const p: BusinessProfile = { state: "CA", county: "San Diego", city: "San Diego", entityType: "llc" };
  const title = "Check San Diego Short-Term Residential Occupancy licensing";
  for (const activity of [
    "vacation-rental",
    "short-term-vacation-rental",
    "airbnb",
    "vrbo",
    "home-sharing",
    "short-term-rental",
  ] as const) {
    expect(read({ ...p, activities: [activity] }, title)?.jurisdiction).toBe("city");
  }
  expect(read({ ...p, activities: ["hotel"], naics: "721110" }, title)).toBeUndefined();
});
