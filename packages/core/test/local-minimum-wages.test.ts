import { buildCalendar, evaluate, localizeText, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// local-minimum-wages-263.test.ts
{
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
}

// local-minimum-wages-264.test.ts
{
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
      "CA",
      "Oakland",
      "Alameda",
      "city",
      "Pay at least the Oakland minimum wage",
      "Oakland’s general minimum wage for covered city work is $17.34 per hour in 2026 and $17.85 per hour starting January 1, 2027. Post the current city notice. Check the separate hotel wage or city-contract living wage where applicable.",
      [
        "https://www.oaklandca.gov/Government/Departments/Workplace-Employment-Standards/Download-Minimum-Wage-and-Hotel-Wage-Posters",
      ],
      ["$17.34", "$17.85", "January 1, 2027"],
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
}
