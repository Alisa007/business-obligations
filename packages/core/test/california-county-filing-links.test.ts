import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases: readonly (readonly [string, string, string, string, Partial<BusinessProfile>])[] = [
  [
    "Shasta",
    "Redding",
    "Check Shasta County’s temporary food vendor permit",
    "https://www.shastacounty.gov/DocumentCenter/View/11336/Application-for-Permit-to-Operate-a-Temporary-Food-Establishment",
    {
      activities: ["food-booth"],
    },
  ],
  [
    "Shasta",
    "Redding",
    "Submit Shasta County’s cottage food application and product labels",
    "https://www.shastacounty.gov/DocumentCenter/View/11291/Cottage-Food-Operations-Application",
    {
      activities: ["cottage-food"],
      homeBased: true,
    },
  ],
  [
    "Shasta",
    "Redding",
    "Complete Shasta County’s full permit form when food facility ownership changes",
    "https://www.shastacounty.gov/DocumentCenter/View/11335/Application-for-Permit-to-Operate-a-Food-Facility",
    {
      naics: "722511",
    },
  ],
  [
    "Shasta",
    "Redding",
    "Check whether to file the Shasta County business personal property return",
    "https://www.shastacounty.gov/475/Annual-Filing-Forms",
    {},
  ],
  [
    "San Francisco",
    "San Francisco",
    "Check whether to file the San Francisco County business personal property return",
    "https://www.sf.gov/file-your-business-property-statement",
    {},
  ],
  [
    "San Francisco",
    "San Francisco",
    "Check the weighing and measuring device registration (San Francisco County)",
    "https://www.sf.gov/sites/default/files/2024-03/Weights_Measures_Permit_Application.pdf",
    {
      naics: "445110",
    },
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "Check San Bernardino County's quarterly lodging tax return",
    "https://sanbernardino-ca.county-taxes.com/tourist",
    {
      naics: "721110",
      inUnincorporatedArea: true,
    },
  ],
  [
    "Imperial",
    "El Centro",
    "Check the cottage food permit or registration (Imperial County)",
    "https://www.icphd.org/assets/EHD-NewAddressForms-2025/Food/Cottage-Food/CFO-Application-8.20.26.pdf",
    {
      homeBased: true,
      naics: "311811",
    },
  ],
  [
    "Imperial",
    "El Centro",
    "Use Imperial County’s temporary food vendor process",
    "https://www.icphd.org/assets/EHD-NewAddressForms-2025/Food/Temporary-Food-Facilities/Temporary-Food-Facility-Application-9-12-25.pdf",
    {
      activities: ["food-booth"],
    },
  ],
  [
    "Shasta",
    "Redding",
    "Check the air district permit (Shasta County)",
    "https://www.shastacounty.gov/452/Air-Quality-Forms-Information",
    { naics: "311811" },
  ],
];
const asOf = "2026-12-16";
it.each(cases)("uses %s’s current filing source (%s)", (county, city, title, source, fields) => {
  const p: BusinessProfile = { state: "CA", county, city, entityType: "llc", isFormed: true, ...fields };
  const item = evaluate(p, { asOf }).items.find((x) => x.title === title);
  expect(item?.jurisdiction).toBe("county");
  expect(item?.url).toContain(source);
  if (county === "San Bernardino") {
    expect(item?.nextDue).toBeUndefined();
    expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  }
});
