import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Burbank",
    "Los Angeles",
    "Use Burbank’s Home Occupation Permit and Business Tax Account",
    "https://www.burbankca.gov/web/community-development/business-license-tax",
    "Business Tax Account",
  ],
  [
    "Chula Vista",
    "San Diego",
    "Submit Chula Vista’s Home Occupation Permit with the new license application",
    "https://www.chulavistaca.gov/415/Apply-for-a-Business-License",
    "with the city business license application",
  ],
  [
    "Costa Mesa",
    "Orange",
    "Complete Costa Mesa’s Home Occupation Permit application",
    "https://www.costamesaca.gov/home/showpublisheddocument/7097/638888766118370000",
    "as well as its business license",
  ],
  [
    "Daly City",
    "San Mateo",
    "Submit the Daly City home permit and business license together",
    "https://www.dalycity.org/1166/Home-Occupation-Permit",
    "concurrent review",
  ],
  [
    "Escondido",
    "San Diego",
    "Check Escondido’s minor or major home occupation classification",
    "https://ecode360.com/43266909",
    "minor and major",
  ],
  [
    "Fairfield",
    "Solano",
    "File Fairfield’s Home Occupation Permit as a Fairfield resident business",
    "https://www.fairfield.ca.gov/government/city-departments/community-development/economic-development/business-licensing",
    "fee does not apply",
  ],
  [
    "Fremont",
    "Alameda",
    "Apply in Fremont’s planning portal for a Home Occupation Permit",
    "https://www.fremont.gov/business/home-based-business-150",
    "Citizen Access",
  ],
  [
    "Fullerton",
    "Orange",
    "Acknowledge Fullerton’s home occupation rules on the registration application",
    "https://www.cityoffullerton.com/government/departments/administrative-services-finance/business-registration/home-occupation",
    "code 49",
  ],
  [
    "Irvine",
    "Orange",
    "Complete Irvine’s residential Home Occupation Permit section",
    "https://cityofirvine.gov/formdirectory/community-development/home-occupation-application",
    "residential Home Occupation Permit section",
  ],
  [
    "West Covina",
    "Los Angeles",
    "Complete West Covina’s Home Occupation Form for a residential business",
    "https://westcovina.hdlgov.com/Home/Home/",
    "200 square feet",
  ],
] as const;
describe("California city home-business pathways (batch 194)", () => {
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
      expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
      expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title)).toBe(
        false,
      );
    },
  );
});
