import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Carlsbad",
    "San Diego",
    "Submit Carlsbad’s waste plan in Green Halo",
    "https://www.carlsbadca.gov/departments/community-development/building/construction-demolition",
    "new_construction",
    "Palomar Transfer Station",
  ],
  [
    "Encinitas",
    "San Diego",
    "File Encinitas form BLD-120 for construction debris",
    "https://www.encinitasca.gov/government/departments/public-works/trash-recycling/construction-demolition-debris",
    "demolition",
    "BLD-120",
  ],
  [
    "Santa Barbara",
    "Santa Barbara",
    "Check Santa Barbara’s permit for hauling job-site waste",
    "https://sustainability.santabarbaraca.gov/utilities/trash-recycling/unscheduled-haulers",
    "demolition",
    "Unscheduled Hauler Permit",
  ],
  [
    "Costa Mesa",
    "Orange",
    "Report construction waste for the whole Costa Mesa project",
    "https://www.costamesaca.gov/government/departments-and-divisions/public-works/waste-collection-and-recycling/construction-and-demolition-building-permit-projects",
    "alteration",
    "entire permit",
  ],
  [
    "Newport Beach",
    "Orange",
    "Check Newport Beach’s demolition hauler deposit",
    "https://www.newportbeachca.gov/home/showpublisheddocument/74869/638555192220270000",
    "demolition",
    "24 to 72 hours",
  ],
  [
    "Rancho Cucamonga",
    "San Bernardino",
    "Claim Rancho Cucamonga’s construction debris deposit",
    "https://www.cityofrc.us/construction-development/construction-and-demolition-diversion-program",
    "demolition",
    "60 days",
  ],
  [
    "Ontario",
    "San Bernardino",
    "Check Ontario’s construction and demolition recycling plan",
    "https://content.ontarioca.gov/sites/default/files/2026-03/Residential%20Correction%20List%20%282025%20CRC%20effective%20Jan%201%2C%202026%29%20-%20Rev%203-12-2026.pdf",
    "alteration",
    "$100,000",
  ],
  [
    "Murrieta",
    "Riverside",
    "Submit Murrieta’s construction waste form DS-153",
    "https://www.murrietaca.gov/954/Debris-Removal",
    "new_construction",
    "cumulative receipt",
  ],
  [
    "Palm Desert",
    "Riverside",
    "File Palm Desert’s debris plan and final report",
    "https://www.palmdesert.gov/community/debris",
    "new_construction",
    "certificate of occupancy",
  ],
  [
    "Palm Springs",
    "Riverside",
    "File Palm Springs’ construction waste certificate and closeout worksheet",
    "https://www.palmspringsca.gov/government/departments/sustainability/recycling-waste-management/construction-demolition-debris",
    "demolition",
    "Certificate of Implementation",
  ],
] as const;
const asOf = "2026-12-16";

it.each(cases)(
  "shows %s's verified debris procedure only for the matching project",
  (city, county, title, source, projectType, marker) => {
    const profile: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      projectTypes: [projectType],
    };
    const read = (p: BusinessProfile) =>
      evaluate({ ...p, isFormed: true }, { asOf }).items.find((x) => x.title === title);
    const item = read(profile);
    expect(item).toMatchObject({
      jurisdiction: "city",
      ruleId: "local.seeded-city",
      frequency: "per_event",
      url: expect.arrayContaining([source]),
      description: expect.stringContaining(marker),
    });
    if (!item?.description) {
      throw new Error("Missing local debris procedure");
    }
    expect(localizeText(item.title, es)).not.toBe(item.title);
    expect(localizeText(item.description, es)).not.toBe(item.description);
    expect(item.nextDue).toBeUndefined();
    expect(read({ ...profile, projectTypes: [] })).toBeUndefined();
    expect(read({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
    expect(read({ ...profile, projectTypes: ["roofing"] })).toBeUndefined();
    expect(planLaunch(profile, { startDate: asOf }).steps.some((step) => step.item.title === title)).toBe(
      true,
    );
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((event) => event.title === title),
    ).toBe(false);
  },
);
