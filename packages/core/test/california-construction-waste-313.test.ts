import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Fremont",
    "Alameda",
    "Submit Fremont’s construction waste plan and final report",
    "https://www.fremont.gov/government/departments/environmental-services/construction-demolition-debris",
    "new_construction",
    "$200,000",
  ],
  [
    "Sunnyvale",
    "Santa Clara",
    "File Sunnyvale’s construction waste plan before permit approval",
    "https://www.sunnyvale.ca.gov/business-and-development/planning-and-building/construction-waste",
    "alteration",
    "50%",
  ],
  [
    "Orange",
    "Orange",
    "Report construction and demolition debris to the City of Orange",
    "https://www.cityoforange.org/our-city/departments/public-works/field-services-division/trash-recycling-and-organics/commercial",
    "demolition",
    "CR&R",
  ],
  [
    "San Francisco",
    "San Francisco",
    "Check San Francisco’s construction debris recovery plan",
    "https://www.sfenvironment.org/construction-demolition-requirements",
    "demolition",
    "75%",
  ],
  [
    "San Jose",
    "Santa Clara",
    "Check San José’s construction diversion deposit and refund",
    "https://www.sanjoseca.gov/your-government/departments-offices/environmental-services/recycling-garbage/construction-demolition-debris/building-permit-holders/construction-and-demolition-diversion-deposit-cddd",
    "alteration",
    "365 days",
  ],
  [
    "Pasadena",
    "Los Angeles",
    "File Pasadena’s construction waste plan and compliance report",
    "https://www.cityofpasadena.net/public-works/engineering-and-construction/construction-and-demolition-debris-recycling/",
    "new_construction",
    "separate city refund",
  ],
  [
    "Sacramento",
    "Sacramento",
    "Submit Sacramento’s building or wrecking waste plan",
    "https://www.cityofsacramento.gov/public-works/recycling-solid-waste/Commercialwasteservices/construction---demolition-recycling",
    "demolition",
    "0.04%",
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "Submit Santa Monica’s construction waste plan in Waste Tracker",
    "https://www.santamonica.gov/process-explainers/how-to-recycle-construction-and-demolition-c-d-material",
    "new_construction",
    "70%",
  ],
  [
    "Palo Alto",
    "Santa Clara",
    "Check Palo Alto’s enhanced construction waste reduction standard",
    "https://www.paloalto.gov/Departments/Planning-Development-Services/Development-Services/Start-the-Permit-Process/Apply-for-a-Planning-Entitlement",
    "alteration",
    "80%",
  ],
  [
    "Oakland",
    "Alameda",
    "File Oakland’s construction recycling plan and final report",
    "https://www.oaklandca.gov/Planning-Building/Building-Construction-Permits-Inspections/Construction-and-Demolition/Construction-and-Demolition-Recycling/Construction-and-Demolition-Recycling-and-Requirements",
    "demolition",
    "demolition-only contractor",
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
