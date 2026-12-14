import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Foster City",
    "San Mateo",
    "Review Foster City’s home occupation standards with your license application",
    "https://www.fostercity.org/sites/default/files/fileattachments/financial_services/page/3551/business_license_application_2018.pdf#page=3",
  ],
  [
    "South San Francisco",
    "San Mateo",
    "Complete South San Francisco’s home occupation zoning form",
    "https://www.ssf.net/files/assets/public/v/1/finance/documents/business-license-form.pdf#page=3",
  ],
  [
    "Menlo Park",
    "San Mateo",
    "Get Menlo Park’s home occupation permit before operating",
    "https://www.menlopark.gov/Government/Departments/Administrative-Services/Finance/Business-license",
  ],
  [
    "San Bruno",
    "San Mateo",
    "Apply for San Bruno’s home occupation permit before operating",
    "https://ecode360.com/45184000",
  ],
  [
    "American Canyon",
    "Napa",
    "Check American Canyon’s initial home occupation permit requirement",
    "https://law.cityofamericancanyon.org/us/ca/cities/american-canyon/code/19.29.040",
  ],
  [
    "Los Altos",
    "Santa Clara",
    "Submit Los Altos’s home occupation form with the business license",
    "https://www.losaltosca.gov/246/Zoning-Approval-Home-Occupation",
  ],
  [
    "Campbell",
    "Santa Clara",
    "Get Campbell’s home occupation permit in addition to the business license",
    "https://www.campbellca.gov/287/Business-Basics-Guide",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Check Redwood City’s rules for a home occupation allowed by right",
    "https://library.municode.com/ca/redwood_city/codes/zoning_code?nodeId=ART31SPUS_31.18STJUSAMAINVEMA",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "Check Cupertino’s standards for a conforming home occupation",
    "https://www.cupertino.gov/Your-City/Departments/Community-Development/Code-Enforcement/Resources/FAQs",
  ],
  [
    "Saratoga",
    "Santa Clara",
    "Complete Saratoga’s home occupation acknowledgement for the license",
    "https://www.saratoga.ca.us/DocumentCenter/View/5799/Business-License-Application-Complete-2025#page=2",
  ],
] as const;
describe("California home-business approvals (batch 205)", () => {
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
    if (city === "American Canyon") {
      expect(own[0]?.description).toContain("previously issued Napa County");
      expect(items(p).some((x) => x.obligationType === "business_license")).toBe(true);
    }
    if (city === "Redwood City") {
      expect(own[0]?.description).toContain("by right");
    }
  });
});
