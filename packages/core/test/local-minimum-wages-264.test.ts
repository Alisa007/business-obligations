import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "WA",
    "Everett",
    "Snohomish",
    "city",
    "Check Everett’s employer-size minimum wage",
    "In 2027, Everett’s minimum is $21.52 per hour for large employers with at least 500 employees, including franchises under common control. Other covered employers (15 to 499 employees or over $2 million in annual gross revenue in Everett) owe $20.52 from January 1 through June 30 and $21.52 starting July 1. Check whether your business is covered.",
    ["https://www.everettwa.gov/3287/Minimum-wage"],
    ["$21.52", "$20.52", "July 1"],
  ],
  [
    "WA",
    "Bellingham",
    "Whatcom",
    "city",
    "Pay at least the Bellingham minimum wage",
    "Bellingham’s minimum wage applies to covered hours worked in city limits. The 2026 rate is $19.13 per hour. The city’s January adjustment is $2.00 above the applicable Washington minimum wage; the state’s published $17.73 rate yields $19.73 per hour beginning January 1, 2027.",
    [
      "https://cob.org/services/business/city-minimum-wage",
      "https://www.lni.wa.gov/workers-rights/wages/minimum-wage/",
    ],
    ["$19.13", "$17.73", "$19.73"],
  ],
  [
    "WA",
    "Burien",
    "King",
    "city",
    "Pay the applicable Burien minimum wage",
    "Under Burien Municipal Code Chapter 5.16, the 2027 hourly minimum for covered city work is $22.49 for employers with 16 or more employees and $20.49 for employers with 15 or fewer. Follow the city’s employee-counting rules; do not use the repealed Chapter 5.15 schedule.",
    ["https://www.burienwa.gov/city_hall/laws_regulations/minimum_wage"],
    ["$22.49", "$20.49", "Chapter 5.16"],
  ],
  [
    "WA",
    "Burien",
    "King",
    "certification",
    "Certify compliance with Burien’s labor standards",
    "Burien requires employers covered by Chapter 5.16 to certify compliance annually, beginning January 31, 2027. Use the city’s compliance guidance. This certification is separate from paying the applicable wage.",
    ["https://www.burienwa.gov/city_hall/laws_regulations/minimum_wage"],
    ["January 31, 2027", "annually"],
  ],
  [
    "NM",
    "Albuquerque",
    "Bernalillo",
    "city",
    "Pay the applicable Albuquerque minimum wage",
    "For covered city work from January 1 through December 31, 2027, Albuquerque’s general minimum wage is $13.00 per hour. The city lists $12.00 if qualifying employer-paid health or childcare benefits reach an annualized $2,500, and a separate $7.215 minimum for tipped employees. Apply any higher applicable wage.",
    ["https://www.cabq.gov/legal/albuquerque-minimum-wage-information"],
    ["$13.00", "$12.00", "$2,500", "$7.215"],
  ],
  [
    "NM",
    "Las Cruces",
    "Doña Ana",
    "city",
    "Pay the applicable Las Cruces minimum wage",
    "For covered hours worked within Las Cruces beginning January 1, 2027, the general minimum wage is $13.47 per hour and the tipped cash wage is $5.39. If cash pay plus eligible tips falls below the applicable minimum, pay the difference.",
    ["https://lascruces.gov/minimum-wage-notice-for-2027/"],
    ["$13.47", "$5.39"],
  ],
  [
    "NM",
    "Santa Fe",
    "Santa Fe",
    "city",
    "Pay at least the City of Santa Fe living wage",
    "The City of Santa Fe’s general living wage for covered work increases to $17.50 per hour on January 1, 2027, under Ordinance 2025-21. This is the city schedule; unincorporated Santa Fe County has different effective dates.",
    ["https://santafenm.gov/media/ordinances_resolutions/2025-21_2.pdf"],
    ["$17.50", "January 1, 2027", "2025-21"],
  ],
  [
    "NM",
    "Santa Fe County",
    "Santa Fe",
    "uninc",
    "Use the phased Santa Fe County living wage dates",
    "For covered businesses in unincorporated Santa Fe County, the county lists $15.40 per hour until the applicable change to $17.50. Its implementation schedule applies $17.50 on January 2, 2027 for employers with 26 or more employees and March 1, 2027 for employers with 25 or fewer. Do not use the City of Santa Fe’s January 1 start date for the county.",
    ["https://www.santafecountynm.gov/livingwage"],
    ["$15.40", "$17.50", "January 2, 2027", "March 1, 2027"],
  ],
  [
    "MD",
    "Howard County",
    "Howard",
    "countywide",
    "Pay the applicable Howard County minimum wage",
    "Howard County lists a $16.00 hourly minimum for all employer sizes from July 1, 2026. Starting January 1, 2027, the county’s published minimum for covered work is $16.45 per hour for all employer sizes. Check county coverage and any applicable higher rate.",
    ["https://www.howardcountymd.gov/finance/minimum-wage"],
    ["$16.00", "$16.45"],
  ],
  [
    "MD",
    "Montgomery County",
    "Montgomery",
    "countywide",
    "Pay the applicable Montgomery County minimum wage",
    "For covered hours worked in Montgomery County starting July 1, 2026, Maryland lists $18.00 per hour for employers with 51 or more employees, $16.50 for 11 to 50, and $15.95 for 10 or fewer. Check the county’s complete definition of a midsize employer and use the new published rates for work from July 1, 2027.",
    ["https://labor.maryland.gov/LABOR/wages/wagehrfacts.shtml"],
    ["$18.00", "$16.50", "$15.95", "July 1, 2027"],
  ],
] as const;

it.each(cases)(
  "checks local labor standards in %s %s",
  (state, place, county, kind, title, description, sources, markers) => {
    const asOf = "2026-12-15";
    const city = kind === "city" || kind === "certification";
    const p: BusinessProfile = {
      state,
      county,
      city: city ? place : kind === "uninc" ? "Agua Fria" : county === "Howard" ? "Columbia" : "Rockville",
      entityType: "llc",
      employeeCount: 12,
      inUnincorporatedArea: kind === "uninc",
    };
    const read = (profile: BusinessProfile, date = asOf) =>
      evaluate({ ...profile, isFormed: true }, { asOf: date }).items.find((x) => x.title === title);
    const item = read(p);
    expect(item).toMatchObject({
      description,
      jurisdiction: city ? "city" : "county",
      category: kind === "certification" ? "filing" : "payment",
      obligationType: kind === "certification" ? "other" : "minimum_wage",
    });
    if (!item) {
      throw new Error("Missing local labor standard");
    }
    for (const source of sources) {
      expect(item.url).toContain(source);
    }
    const translated = localizeText(item.description, es);
    expect(localizeText(item.title, es)).not.toBe(title);
    expect(translated).not.toBe(description);
    for (const marker of markers) {
      expect(item.description).toContain(marker);
      if (marker.startsWith("$")) {
        expect(translated).toContain(marker);
      }
    }
    expect(read(p, "2027-01-02")?.description).toBe(description);
    expect(read({ ...p, employeeCount: 0 })).toBeUndefined();
    if (kind === "countywide") {
      expect(read({ ...p, inUnincorporatedArea: true })?.description).toBe(description);
      expect(read({ ...p, county: "Baltimore", city: "Towson" })).toBeUndefined();
    } else {
      expect(
        read({ ...p, inUnincorporatedArea: city, ...(kind === "uninc" ? { city: "Santa Fe" } : {}) }),
      ).toBeUndefined();
    }
    expect(planLaunch(p, { startDate: asOf }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(item.nextDue).toBeUndefined();
    const calendar = buildCalendar(p, { from: asOf, to: "2028-02-01" });
    expect(calendar.events.some((x) => x.title === title)).toBe(false);
    expect(toICS(calendar.events)).not.toContain(title);
  },
);
