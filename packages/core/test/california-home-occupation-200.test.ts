import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Greenfield",
    "Monterey",
    "Get Greenfield Planning clearance for a covered home business",
    "https://ecode360.com/47084606",
  ],
  [
    "King City",
    "Monterey",
    "Get King City’s home occupation permit before applying for the business license",
    "https://kingcity.com/m/faq?cat=21",
  ],
  [
    "Sand City",
    "Monterey",
    "Apply to Sand City Planning for a home occupation permit",
    "https://sandcity.org/city-forms/",
  ],
  [
    "Seaside",
    "Monterey",
    "Obtain Seaside’s home occupation permit and business license",
    "https://ci.seaside.ca.us/DocumentCenter/View/11185/Application-for-Home-Occupation-Permitpdf",
  ],
  [
    "Marina",
    "Monterey",
    "Use Marina’s Planning Services application for a home occupation",
    "https://cityofmarina.org/685/Business-Guide",
  ],
  [
    "Pacific Grove",
    "Monterey",
    "Get Pacific Grove zoning clearance for a local home business",
    "https://pacificgrove.hdlgov.com/Home/Home/",
  ],
  [
    "Capitola",
    "Santa Cruz",
    "Apply for Capitola’s home occupation permit in addition to the business license",
    "https://www.cityofcapitola.gov/878/Start-a-Business",
  ],
  [
    "Watsonville",
    "Santa Cruz",
    "Check whether Watsonville requires a home occupation permit",
    "https://ecode360.com/51606402",
  ],
  [
    "Scotts Valley",
    "Santa Cruz",
    "Complete the Scotts Valley home occupation review",
    "https://www.scottsvalley.gov/DocumentCenter/View/113/Home-Occupation-Form-PDF",
  ],
  [
    "Santa Cruz",
    "Santa Cruz",
    "Get Santa Cruz zoning clearance for a covered home business",
    "https://www.santacruzca.gov/Government/City-Departments/Community-Development/Forms-and-Resources",
  ],
] as const;
describe("California home-business approvals (batch 200)", () => {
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
    if (city === "Watsonville") {
      expect(own[0]?.description).toContain("annual income under $500");
    }
  });
});
