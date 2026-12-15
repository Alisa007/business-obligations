import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "AZ",
    "Tucson",
    "Pima",
    "city",
    "Pay at least the Tucson minimum wage",
    "For covered work within Tucson, the general minimum wage is $15.45 per hour in 2026 and $16.00 per hour from January 1 through December 31, 2027. Use the applicable city poster.",
    "https://www.tucsonaz.gov/Departments/Business-Services-Department/Tucson-Minimum-Wage-Act",
    ["$15.45", "$16.00"],
  ],
  [
    "AZ",
    "Flagstaff",
    "Coconino",
    "city",
    "Pay at least the Flagstaff minimum wage",
    "Flagstaff’s minimum wage for covered city work is $18.35 per hour in 2026 and $18.95 per hour starting January 1, 2027. Covered workers are entitled to the full local wage even if they receive tips.",
    "https://flagstaff.az.gov/3520/Minimum-Wage",
    ["$18.35", "$18.95"],
  ],
  [
    "CO",
    "Denver",
    "Denver",
    "city",
    "Pay at least the Denver minimum wage",
    "Denver’s general minimum wage for covered work in the city and county is $19.29 per hour in 2026 and $19.84 per hour starting January 1, 2027. Check Denver Labor’s separate food and beverage tip-credit rules before applying a credit.",
    "https://www.denvergov.org/Government/Agencies-Departments-Offices/Agencies-Departments-Offices-Directory/Auditors-Office/Denver-Labor/Citywide-Minimum-Wage/Minimum-Wage",
    ["$19.29", "$19.84"],
  ],
  [
    "CO",
    "Boulder",
    "Boulder",
    "city",
    "Pay at least the Boulder minimum wage",
    "For covered work within the City of Boulder, the general local minimum wage is $16.82 per hour in 2026 and $18.17 per hour starting January 1, 2027. The city rate is distinct from the rate for unincorporated Boulder County.",
    "https://bouldercolorado.gov/local-minimum-wage",
    ["$16.82", "$18.17"],
  ],
  [
    "CO",
    "Boulder County",
    "Boulder",
    "county",
    "Pay at least the Boulder County minimum wage",
    "For covered work in unincorporated Boulder County, the minimum wage is $16.82 per hour in 2026 and $17.43 per hour starting January 1, 2027. Use the county’s address lookup to confirm that an address is unincorporated. The City of Boulder has a separate rate.",
    "https://bouldercounty.gov/departments/commissioners/local-minimum-wage/",
    ["$16.82", "$17.43"],
  ],
  [
    "WA",
    "Seattle",
    "King",
    "city",
    "Pay at least the Seattle minimum wage",
    "Seattle’s minimum wage for covered work within city limits is $21.30 per hour in 2026 and $22.14 per hour starting January 1, 2027. The citywide rate does not vary by employer size.",
    "https://laborstandards.seattle.gov/2026/09/28/office-of-labor-standards-announces-seattles-2027-minimum-wage/",
    ["$21.30", "$22.14"],
  ],
  [
    "WA",
    "Renton",
    "King",
    "city",
    "Check whether the Renton minimum wage applies",
    "Starting January 1, 2027, Renton’s local minimum wage is $22.28 per hour for covered large and midsize employers, ending the midsize phase-in. Check the city’s coverage table for worldwide employee counts, applicable franchise rules and the threshold of over $2 million in annual gross revenue in Renton. Do not apply the city rate to exempt small employers.",
    "https://www.rentonwa.gov/City-Services/Tax-and-Licensing/Labor-Standards",
    ["$22.28", "over $2 million"],
  ],
  [
    "WA",
    "King County",
    "King",
    "county",
    "Pay at least the King County minimum wage",
    "Starting January 1, 2027, the minimum wage for covered work in unincorporated King County is $21.57 per hour. The only 2027 reduced rate is $19.57 for employers with 15 or fewer employees and less than $2 million in annual gross revenue. The county’s separate 2026 tiers do not carry forward, and incorporated cities may have their own rules.",
    "https://kingcounty.gov/en/dept/local-services/governance-leadership/local-government-for-unincorporated-king-county/minimum-wage",
    ["$21.57", "$19.57", "15 or fewer"],
  ],
  [
    "MN",
    "Minneapolis",
    "Hennepin",
    "city",
    "Pay at least the Minneapolis minimum wage",
    "For covered work in Minneapolis, the local minimum wage is $16.37 per hour in 2026 and $17.02 per hour starting January 1, 2027. The same general rate applies across employer sizes and tips do not count toward it.",
    "https://minimumwage.minneapolismn.gov/",
    ["$16.37", "$17.02"],
  ],
  [
    "MN",
    "Saint Paul",
    "Ramsey",
    "city",
    "Pay at least the Saint Paul minimum wage",
    "Starting January 1, 2027, Saint Paul’s hourly minimums are $17.02 for employers with 101 or more employees, $16.37 for 6 to 100, and $14.25 for 5 or fewer. On July 1, 2027, the 6-to-100 tier rises to $17.02 and the 5-or-fewer tier rises to $15.00; the 101-or-more tier stays at $17.02. Use the city’s employee-counting rules.",
    "https://www.stpaul.gov/news/announcing-city-saint-paul-minimum-wage-rates-2027",
    ["$17.02", "$16.37", "$14.25", "$15.00", "July 1, 2027"],
  ],
] as const;

it.each(cases)(
  "checks the 2027 minimum wage in %s %s",
  (state, place, county, kind, title, description, source, markers) => {
    const asOf = "2026-12-15";
    const p: BusinessProfile = {
      state,
      county,
      city: kind === "city" ? place : state === "CO" ? "Niwot" : "Bryn Mawr-Skyway",
      entityType: "llc",
      employeeCount: 12,
      inUnincorporatedArea: kind === "county",
    };
    const read = (profile: BusinessProfile, date = asOf) =>
      evaluate({ ...profile, isFormed: true }, { asOf: date }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({
      description,
      jurisdiction: kind,
      category: "payment",
      obligationType: "minimum_wage",
    });
    if (!item) {
      throw new Error("Missing local wage rule");
    }
    expect(item.url).toContain(source);
    expect(localizeText(item.title, es)).not.toBe(title);
    const translated = localizeText(item.description, es);
    expect(translated).not.toBe(description);
    for (const marker of markers) {
      expect(item.description).toContain(marker);
      if (marker.startsWith("$")) {
        expect(translated).toContain(marker);
      }
    }
    expect(read(p, "2027-01-01")?.description).toBe(description);
    expect(read({ ...p, employeeCount: 0 })).toBeUndefined();
    expect(
      read({
        ...p,
        inUnincorporatedArea: kind === "city",
        ...(kind === "county" ? { city: state === "CO" ? "Boulder" : "Seattle" } : {}),
      }),
    ).toBeUndefined();
    expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(item.nextDue).toBeUndefined();
    const calendar = buildCalendar(p, { from: asOf, to: "2028-01-01" });
    expect(calendar.events.some((x) => x.title === title)).toBe(false);
    expect(toICS(calendar.events)).not.toContain(title);
  },
);
