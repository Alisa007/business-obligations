import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Brisbane",
    "San Mateo",
    "Use Brisbane’s home business occupation permit checklist",
    "https://www.brisbaneca.gov/DocumentCenter/View/969/Home-Occupation-Permit-PDF",
  ],
  [
    "Clearlake",
    "Lake",
    "Get Clearlake’s home occupation permit for a covered business",
    "https://www.clearlake.ca.us/DocumentCenter/View/2511/Zoning-Ordinance--Updated-Jan-2025#page=104",
  ],
  [
    "Half Moon Bay",
    "San Mateo",
    "Submit Half Moon Bay’s home occupation information before license issuance",
    "https://www.halfmoonbay.gov/163/Residential-Based-Business",
  ],
  [
    "Millbrae",
    "San Mateo",
    "Apply for Millbrae’s home occupation permit as well as the business license",
    "https://www.ci.millbrae.ca.us/402/Starting-a-Business-in-the-City-of-Millb",
  ],
  [
    "San Carlos",
    "San Mateo",
    "Use San Carlos’s residential zoning review form",
    "https://sancarlos.hdlgov.com/Apply/Apply1/BusinessLicense",
  ],
  [
    "Belmont",
    "San Mateo",
    "Submit Belmont’s home occupation affidavit with the license application",
    "https://belmont.hdlgov.com/Home/Home/BusinessLicense",
  ],
  [
    "Ukiah",
    "Mendocino",
    "Obtain Ukiah zoning clearance for a covered home business",
    "https://cityofukiah.com/wp-content/uploads/2024/03/Home-Occupations_2024.pdf",
  ],
  [
    "Sonoma",
    "Sonoma",
    "Use the City of Sonoma home occupation permit application",
    "https://storage.googleapis.com/proudcity/sonomaca/uploads/2017/12/HomeOccupationPermit-2.27.2023.pdf",
  ],
  [
    "Colma",
    "San Mateo",
    "Check which Colma approval applies to the proposed home business",
    "https://storage.googleapis.com/proudcity/colmaca/2017/04/497cfa0c-5.03-zoning-code_2024_2026-updates.pdf#page=145",
  ],
] as const;
describe("California home-business approvals (batch 202)", () => {
  it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
    const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
    const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
    const own = items(p).filter((x) => x.jurisdiction === "city" && x.obligationType === "home_occupation");
    expect(own).toHaveLength(1);
    expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
    expect(JSON.stringify(own[0])).toContain(source);
    expect(localizeText(own[0]?.description ?? "", es)).not.toBe(own[0]?.description);
    expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
    expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
    expect(items({ ...p, inUnincorporatedArea: true }).some((x) => x.title === title)).toBe(false);
    expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
      false,
    );
    expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
      false,
    );
  });
});

it("separates the conditional Humboldt County home approval from its license and city rules", () => {
  const title = "Check Humboldt County’s home occupation approval before applying";
  const p: BusinessProfile = {
    state: "CA",
    county: "Humboldt",
    city: "McKinleyville",
    inUnincorporatedArea: true,
    homeBased: true,
    entityType: "llc",
  };
  const withCounty = evaluate(p, { asOf: date }).items;
  const own = withCounty.find((x) => x.title === title);
  expect(own).toMatchObject({ kind: "prompt", jurisdiction: "county", frequency: "once" });
  expect(own?.description).toContain("may be required");
  expect(withCounty.some((x) => x.title.includes("Humboldt County business license"))).toBe(true);
  expect(localizeText(own?.description ?? "", es)).not.toBe(own?.description);
  for (const profile of [
    { state: "CA", county: "Humboldt", city: "Eureka", homeBased: true, entityType: "llc" } as const,
    { ...p, city: "Eureka", inUnincorporatedArea: false },
    { ...p, homeBased: false },
  ]) {
    expect(evaluate(profile, { asOf: date }).items.some((x) => x.title === title)).toBe(false);
  }
  expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
  expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
    false,
  );
});
