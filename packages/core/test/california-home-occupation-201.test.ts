import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Blue Lake",
    "Humboldt",
    "File Blue Lake’s home occupation application with the City Clerk",
    "https://bluelake.ca.gov/city-services/business-licensing/",
  ],
  [
    "Cloverdale",
    "Sonoma",
    "Obtain Cloverdale’s home occupation permit and keep the business license current",
    "https://ecode360.com/48028989",
  ],
  [
    "Eureka",
    "Humboldt",
    "Check which Eureka planning approval your home business needs",
    "https://codelibrary.amlegal.com/codes/eureka/latest/eureka_ca/0-0-0-59343",
  ],
  [
    "Ferndale",
    "Humboldt",
    "Use Ferndale’s home occupation permit application",
    "https://ci.ferndale.ca.us/wp/permits/home-occupancy-permit.pdf",
  ],
  [
    "Mount Shasta",
    "Siskiyou",
    "Select the Mount Shasta home occupation permit for your activity",
    "https://www.mtshastaca.gov/media/2161",
  ],
  [
    "Weed",
    "Siskiyou",
    "Apply for Weed’s home occupation permit separately from the business license",
    "https://weed.hdlgov.com/Home/Home",
  ],
  [
    "Willits",
    "Mendocino",
    "Use the Willits home occupation permit form for a home location",
    "https://www.cityofwillits.org/DocumentCenter/View/1758/Home-Occupation-Permit_fillablepdf",
  ],
  [
    "Lakeport",
    "Lake",
    "Apply for Lakeport’s zoning permit for a covered home business",
    "https://cms7files.revize.com/lakeportca/Home%20Occupation%20Fillable.pdf",
  ],
  [
    "Mendota",
    "Fresno",
    "Obtain Mendota home occupation approval before the business license",
    "https://cityofmendota.com/wp-content/uploads/2024/04/4-3-24-Special-Planning-Commission-Meeting-Agenda-Packet.pdf#page=186",
  ],
  [
    "Crescent City",
    "Del Norte",
    "Check Crescent City’s planning route for a home occupation",
    "https://www.crescentcity.org/media/Community-Development/General%20Development%20Permit%20Application.pdf",
  ],
] as const;
describe("California home-business approvals (batch 201)", () => {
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
    if (city === "Eureka") {
      expect(own[0]?.description).toContain("Minor Use Permit");
    }
    if (city === "Crescent City") {
      expect(own[0]?.description).toContain("which approval applies");
    }
  });
});
