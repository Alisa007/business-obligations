import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Hillsborough",
    "San Mateo",
    "Check Hillsborough’s home business permit",
    "https://www.hillsborough.net/FAQ/Topic?mobile=ON&topic=23",
    "city",
    "",
  ],
  [
    "Monte Sereno",
    "Santa Clara",
    "Check Monte Sereno’s qualifying home occupation exception",
    "https://montesereno.org/DocumentCenter/View/643/Home-Occupation-Regulations#page=1",
    "city",
    "",
  ],
  [
    "Morgan Hill",
    "Santa Clara",
    "Use Morgan Hill’s home occupation license application pathway",
    "https://www.morganhill.ca.gov/DocumentCenter/View/40641/Business-License-Application-PDF#page=1",
    "city",
    "",
  ],
  [
    "Sebastopol",
    "Sonoma",
    "Complete Sebastopol’s home business questions and site plan",
    "https://sebastopol.progressivecloud.net/blwebapplication/",
    "city",
    "",
  ],
  [
    "Healdsburg",
    "Sonoma",
    "Check Healdsburg’s zoning standards for a home business",
    "https://healdsburg.gov/DocumentCenter/View/850/Home-Occupations-Home-Based-Businesses-PDF#page=1",
    "city",
    "",
  ],
  [
    "Fortuna",
    "Humboldt",
    "Check Fortuna’s standards for a residential accessory business",
    "https://ecode360.com/50107825",
    "city",
    "",
  ],
  [
    "Fort Bragg",
    "Mendocino",
    "Check Fort Bragg’s zoning standards for a home business",
    "https://www.fortbraggca.gov/services/doing_business/new_business_city_requirements.php",
    "city",
    "",
  ],
  [
    "Kelseyville",
    "Lake",
    "Check Lake County’s parcel-specific home occupation standards",
    "https://tax.lakecountyca.gov/577/Zoning-Permits",
    "county",
    "Lakeport",
  ],
  [
    "Guerneville",
    "Sonoma",
    "Check Permit Sonoma’s home occupation zoning pathway",
    "https://library.municode.com/ca/sonoma_county/codes/code_of_ordinances?nodeId=CH26CCOZOREDI_ARTIINGE_S26C-8CODIEN",
    "county",
    "Santa Rosa",
  ],
  [
    "Mendocino",
    "Mendocino",
    "Use Mendocino County’s home occupation business-license checklist",
    "https://www.mendocinocounty.gov/home/showpublisheddocument/75595/639034640735200000#page=1",
    "county",
    "Ukiah",
  ],
] as const;
describe("California home-business approvals (batch 206)", () => {
  it.each(rows)(
    "routes a covered home business in %s",
    (city, county, title, source, jurisdiction, incorporatedCity) => {
      const isCounty = jurisdiction === "county";
      const p: BusinessProfile = {
        state: "CA",
        county,
        city,
        homeBased: true,
        entityType: "llc",
        inUnincorporatedArea: isCounty,
      };
      const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
      const own = items(p).filter(
        (x) => x.jurisdiction === jurisdiction && x.obligationType === "home_occupation",
      );
      expect(own).toHaveLength(1);
      expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
      expect(JSON.stringify(own[0])).toContain(source);
      expect(localizeText(own[0]?.description ?? "", es)).not.toBe(own[0]?.description);
      expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
      expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
      expect(
        items({ ...p, city: incorporatedCity || city, inUnincorporatedArea: !isCounty }).some(
          (x) => x.title === title,
        ),
      ).toBe(false);
      expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
        false,
      );
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );
});
