import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Pittsburg",
    "Contra Costa",
    "Use Pittsburg’s Planning application for a home occupation",
    "https://www.pittsburgca.gov/home/showpublisheddocument/7703/637479142624630000",
  ],
  [
    "Brentwood",
    "Contra Costa",
    "Check Brentwood’s home occupation use permit requirements",
    "https://ecode360.com/43627281",
  ],
  [
    "Oakley",
    "Contra Costa",
    "Attach Oakley’s home occupation application when required",
    "https://www.oakleyca.gov/163/Business-License-Information",
  ],
  [
    "Danville",
    "Contra Costa",
    "Apply to Danville Planning for a home occupation permit",
    "https://www.danville.ca.gov/DocumentCenter/View/4916/Home-Business-Requirements-PDF",
  ],
  [
    "Martinez",
    "Contra Costa",
    "Use Martinez’s home occupation application for a home business",
    "https://martinez.hdlgov.com/Home/Home",
  ],
  [
    "Orinda",
    "Contra Costa",
    "Submit Orinda’s home occupation form to Planning",
    "https://www.cityoforinda.gov/DocumentCenter/View/1918/Home-Occupation-Application",
  ],
  [
    "Pinole",
    "Contra Costa",
    "Apply for Pinole’s home occupation permit and keep the business license current",
    "https://codelibrary.amlegal.com/codes/pinole/latest/pinole_ca/0-0-0-11088",
  ],
  [
    "Pleasant Hill",
    "Contra Costa",
    "Check whether your Pleasant Hill home business needs a permit",
    "https://ecode360.com/49383715",
  ],
  [
    "San Pablo",
    "Contra Costa",
    "Complete San Pablo’s home occupation permit form",
    "https://www.sanpabloca.gov/907/Business-License",
  ],
  [
    "Lafayette",
    "Contra Costa",
    "Check Lafayette’s home occupation rules for your residence",
    "https://www.lovelafayette.org/business/business-licenses",
  ],
] as const;
describe("California home-business approvals (batch 204)", () => {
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
    if (city === "Lafayette") {
      expect(own[0]?.description).toContain("does not issue a general business license");
      expect(items(p).some((x) => x.ruleId === "local.business-license")).toBe(false);
    }
    if (city === "Pleasant Hill") {
      expect(own[0]?.description).toContain("Permit triggers include");
    }
  });
});
