import { expect, it } from "vitest";
import { evaluate, buildCalendar, type BusinessProfile } from "../src";
const cases: readonly (readonly [
  string,
  string,
  string,
  string,
  Partial<BusinessProfile>,
  "city" | "county",
])[] = [
  [
    "Alameda",
    "Oakland",
    "Check whether to file the Alameda County business personal property return",
    "https://www.acassessor.org/business-owners/",
    {},
    "county",
  ],
  [
    "Amador",
    "Jackson",
    "Check whether to file the Amador County business personal property return",
    "https://www.amadorcounty.gov/government/assessor/forms",
    {},
    "county",
  ],
  [
    "El Dorado",
    "Placerville",
    "Check whether to file the El Dorado County business personal property return",
    "https://www.eldoradocounty.ca.gov/County-Government/County-Departments/Assessor/Forms",
    {},
    "county",
  ],
  [
    "Kings",
    "Hanford",
    "Check whether to file the Kings County business personal property return",
    "https://www.countyofkingsca.gov/departments/general-services/assessor-clerk-recorder/assessor/business-property-information",
    {},
    "county",
  ],
  [
    "Lake",
    "Lakeport",
    "Check whether to file the Lake County business personal property return",
    "https://www.lakecountyca.gov/279/Business",
    {},
    "county",
  ],
  [
    "Mariposa",
    "Mariposa",
    "Check whether to file the Mariposa County business personal property return",
    "https://www.mariposacounty.gov/391/Forms",
    {},
    "county",
  ],
  [
    "Nevada",
    "Nevada City",
    "Check whether to file the Nevada County business personal property return",
    "https://nevadacountyca.gov/3294/Filing-Business-Property-Statements",
    {},
    "county",
  ],
  [
    "Shasta",
    "Redding",
    "Check the hazardous materials permit (CUPA) (Shasta County)",
    "https://www.shastacounty.gov/744/Hazardous-Materials-Program",
    {
      naics: "311811",
    },
    "county",
  ],
  [
    "Yolo",
    "Woodland",
    "Check the air quality rules (Yolo County)",
    "https://www.ysaqmd.org/permits/forms-applications/",
    {
      naics: "311811",
    },
    "county",
  ],
  [
    "San Francisco",
    "San Francisco",
    "Check San Francisco Public Health Emergency Leave",
    "https://www.sf.gov/information--public-health-emergency-leave-ordinance",
    {
      employeeCount: 101,
    },
    "city",
  ],
];
const asOf = "2026-12-16";

it.each(cases)(
  "links %s’s relevant filing or program (%s)",
  (county, city, title, source, fields, jurisdiction) => {
    const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", isFormed: true, ...fields };
    const item = evaluate(p, { asOf }).items.find((x) => x.title === title);
    expect(item?.jurisdiction).toBe(jurisdiction);
    expect(item?.url).toContain(source);
    if (title.startsWith("Check whether to file")) {
      expect(item?.nextDue).toBeUndefined();
      expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    }
  },
);
