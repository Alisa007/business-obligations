import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "Visalia",
    "Tulare",
    "Get Visalia’s home occupation permit as well as the business tax certificate",
    "https://www.visalia.gov/650/Licenses-Permits",
    "separate Business Tax Certificate",
  ],
  [
    "Selma",
    "Fresno",
    "Check Selma’s minor or major home occupation path",
    "https://codelibrary.amlegal.com/codes/selmaca/latest/selma_ca/0-0-0-27738",
    "minor operations follow different standards",
  ],
  [
    "Sanger",
    "Fresno",
    "Check Sanger’s home occupation form before filing for the business license",
    "https://www.ci.sanger.ca.us/399/Fees",
    "may be required",
  ],
  [
    "Reedley",
    "Fresno",
    "Submit Reedley’s home occupation application through Zone Clearance",
    "https://codelibrary.amlegal.com/codes/reedleyca/latest/reedley_ca/0-0-0-14261",
    "maintain the business license separately",
  ],
  [
    "Dinuba",
    "Tulare",
    "Apply for Dinuba’s home business license and permit through Finance",
    "https://ecode360.com/50899756",
    "directs residents to Finance",
  ],
  [
    "Exeter",
    "Tulare",
    "Submit Exeter’s home occupation permit application with the business license",
    "https://cityofexeter.ca.gov/license/",
    "with the business license application",
  ],
  [
    "Kerman",
    "Fresno",
    "Get Kerman’s home occupation approval before the business license is issued",
    "https://ecode360.com/50205682",
    "five days after approval",
  ],
  [
    "Corcoran",
    "Kings",
    "Check Corcoran’s home occupation standards and conditional use route",
    "https://codelibrary.amlegal.com/codes/corcoranca/latest/corcoran_ca/0-0-0-9330",
    "does not require a special use permit",
  ],
  [
    "Fowler",
    "Fresno",
    "Apply for Fowler’s home occupation permit before business license issuance",
    "https://www.fowlercity.org/media/4166",
    "before a business license can be issued",
  ],
  [
    "Orange Cove",
    "Fresno",
    "Confirm Orange Cove’s Planning clearance or home occupation permit",
    "https://cityoforangecove.com/finance-faq/",
    "zoning clearance or a home occupation use permit",
  ],
] as const;
describe("California city home-business pathways (batch 197)", () => {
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
