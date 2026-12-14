import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Rio Dell",
    "Humboldt",
    "Use Rio Dell’s home occupation supplemental form",
    "https://www.cityofriodell.ca.gov/270/Business-Licenses",
  ],
  [
    "Galt",
    "Sacramento",
    "Get Galt’s home occupation permit before starting",
    "https://ecode360.com/47804904",
  ],
  ["Elk Grove", "Sacramento", "Check Elk Grove’s home occupation standards", "https://ecode360.com/50246525"],
  [
    "Calistoga",
    "Napa",
    "Submit Calistoga’s home occupation agreement to Planning",
    "https://www.calistogaca.gov/Services/Copy-of-Businesses-1/Copy-of-Business-License-FAQs-1",
  ],
  [
    "St. Helena",
    "Napa",
    "Include St. Helena’s home occupation form with the business license",
    "https://www.cityofsthelena.gov/161/Business-Licenses",
  ],
  [
    "Yountville",
    "Napa",
    "Check which Yountville home occupation approval applies",
    "https://ecode360.com/42571043",
  ],
  [
    "Napa",
    "Napa",
    "Include Napa’s home occupation form in the business license application",
    "https://www.cityofnapa.org/DocumentCenter/View/10214/ED-Small-Business-Startup-Guide#page=8",
  ],
  [
    "Dixon",
    "Solano",
    "Apply for Dixon’s home occupation permit for a home business",
    "https://www.cityofdixonca.gov/ApplyforaBusinessLicense",
  ],
  [
    "Suisun City",
    "Solano",
    "Get Development Services approval for a Suisun City home occupation",
    "https://www.suisun.com/Departments/Finance-Department/Business-Licenses",
  ],
  [
    "Rio Vista",
    "Solano",
    "Use Rio Vista’s home occupation use permit application",
    "https://www.riovistacity.com/media/9061",
  ],
] as const;
describe("California home-business approvals (batch 203)", () => {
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
    if (city === "Elk Grove") {
      expect(own[0]?.description).toContain("does not need a special city planning permit");
      expect(items(p).some((x) => x.obligationType === "business_license")).toBe(true);
    }
    if (city === "Dixon") {
      expect(own[0]?.description).toContain("not a waiver");
    }
  });
});
