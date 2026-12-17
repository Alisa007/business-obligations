import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Stockton",
    "San Joaquin",
    "Get Stockton’s home permit number before applying for a business license",
    "https://ecode360.com/43717378",
    "approved permit number",
  ],
  [
    "Manteca",
    "San Joaquin",
    "Complete Manteca’s zoning review and home occupation application",
    "https://ecode360.com/44092856",
    "administrative zoning conformance",
  ],
  [
    "Tracy",
    "San Joaquin",
    "Check Tracy’s Home Occupation Permit before running a business from home",
    "https://www.cityoftracy.org/Departments/Finance/Business-License-Tax",
    "business license tax certificate",
  ],
  [
    "Pasadena",
    "Los Angeles",
    "Get Pasadena’s Home Occupation Permit approved before getting the business license",
    "https://www.cityofpasadena.net/city-services/home-occupation-permit/",
    "signed permission",
  ],
  [
    "Sunnyvale",
    "Santa Clara",
    "Confirm Sunnyvale’s Planning review for a home-based business license",
    "https://ecode360.com/42730950",
    "detached habitable spaces",
  ],
  [
    "Hayward",
    "Alameda",
    "Check whether Hayward classifies your home business as an expanded home occupation",
    "https://gocodebook.com/library/us/ca/hayward/chapter-10-planning-zoning-and-subdivisions/article-1-zoning-ordinance",
    "expanded-use review",
  ],
  [
    "Orange",
    "Orange",
    "Check the City of Orange’s limits for a home occupation",
    "https://ecode360.com/44843088",
    "one client at a time",
  ],
  [
    "Garden Grove",
    "Orange",
    "Check Garden Grove’s ordinary home office limits before licensing",
    "https://ggcity.org/finance/business-license-faqs",
    "apparent from outside",
  ],
  [
    "San Rafael",
    "Marin",
    "Check the Planning standards in San Rafael’s home-business license review",
    "https://gocodebook.com/library/us/ca/san-rafael/title-14-zoning/division-iv-regulations-applying-in-all-or-several-districts/chapter-14.16-site-and-use-regulations",
    "part of the application",
  ],
  [
    "Riverside",
    "Riverside",
    "Check Riverside’s home occupation zoning when applying for business tax registration",
    "https://library.municode.com/ca/riverside/codes/code_of_ordinances?nodeId=PTIICOOR_TIT19ZO_ARTVBAZOREUSDEPR_CH19.147DOSPPLZODS_19.147.020PELAUS",
    "incidental uses",
  ],
] as const;
describe("California city home-business pathways (batch 195)", () => {
  it.each(rows)(
    "shows %s home instructions for a covered home-business profile (%s, %s)",
    (city, county, title, source, detail) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        homeBased: true,
      };
      const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
      const item = items(p).find((x) => x.title === title);
      expect(item).toMatchObject({
        kind: "prompt",
        jurisdiction: "city",
        frequency: "once",
        obligationType: "home_occupation",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(item?.ruleId).toBe("local.seeded-city");
      expect(JSON.stringify(item)).toContain(source);
      expect(item?.description).toContain(detail);
      expect(
        items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
      ).toHaveLength(1);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(true);
      expect(items({ ...p, activities: ["family-child-care-home"] }).some((i) => i.title === title)).toBe(
        false,
      );
      expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
      expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title)).toBe(
        false,
      );
    },
  );
});
