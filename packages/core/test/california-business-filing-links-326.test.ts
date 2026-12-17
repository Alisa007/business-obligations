import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";
const cases = [
  [
    "Colusa",
    "Colusa",
    "county",
    "Check whether to file the Colusa County business personal property return",
    "https://countyofcolusaca.gov/87/Personal-Property",
  ],
  [
    "Mendocino",
    "Ukiah",
    "county",
    "Check whether to file the Mendocino County business personal property return",
    "https://www.mendocinocounty.gov/All-Departments/Assessor-County-Clerk-Recorder-Elections/Assessor-Services-Forms",
  ],
  [
    "Los Angeles",
    "Avalon",
    "city",
    "Obtain and renew an Avalon business license",
    "https://www.cityofavalon.gov/201/Applications-Licenses-Forms",
  ],
  [
    "Sonoma",
    "Cotati",
    "city",
    "Obtain a Cotati business license or tax certificate",
    "https://www.cotaticity.gov/472/Business-License",
  ],
  [
    "Los Angeles",
    "La Habra Heights",
    "city",
    "Obtain a La Habra Heights business license",
    "https://www.lhhcity.org/166/Planning",
  ],
  [
    "Siskiyou",
    "Mount Shasta",
    "city",
    "Obtain a Mount Shasta business license",
    "https://www.mtshastaca.gov/sites/g/files/vyhlif14156/files/media/finance/file/5111/Business%20License%20Full%20App.pdf",
  ],
  [
    "San Mateo",
    "Menlo Park",
    "city",
    "Obtain and renew a Menlo Park business license",
    "https://www.menlopark.gov/Government/Departments/Administrative-Services/Finance/Business-license",
  ],
  [
    "Merced",
    "Merced",
    "city",
    "Apply for the Merced business license",
    "https://www.cityofmerced.gov/business-and-development/business-licenses/business-license-applications",
  ],
  [
    "San Diego",
    "San Marcos",
    "city",
    "Obtain and renew the San Marcos business license",
    "https://www.sanmarcosca.gov/City-Government/Finance/Business-Licenses",
  ],
  [
    "Tulare",
    "Woodlake",
    "city",
    "Obtain a Woodlake business license or tax certificate",
    "https://cityofwoodlake.com/departments/planning/",
  ],
] as const;
const asOf = "2026-12-17";
it.each(cases)("uses the current filing guidance for %s / %s", (county, city, jurisdiction, title, url) => {
  const profile: BusinessProfile = {
    state: "CA",
    city,
    county,
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: false,
  };
  const item = evaluate(profile, { asOf }).items.find((candidate) => candidate.title === title);
  expect(item?.jurisdiction).toBe(jurisdiction);
  expect(item?.url?.[0]).toBe(url);
  if (jurisdiction === "county") {
    expect(item?.nextDue).toBeUndefined();
    expect(
      buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.some((event) => event.title === title),
    ).toBe(false);
  }
});
