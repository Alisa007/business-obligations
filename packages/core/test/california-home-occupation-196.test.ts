import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Clovis",
    "Fresno",
    "Complete Clovis’s Home Occupation Application before business registration",
    "https://businesslicense.cityofclovis.com/",
    "before submitting the business registration application",
  ],
  [
    "Lodi",
    "San Joaquin",
    "Use Lodi’s home occupation permit application for a business based in a city residence",
    "https://www.lodi.gov/DocumentCenter/View/7301/Home-Occupation-Permit-Application-2024-PDF",
    "approved county application",
  ],
  [
    "Madera",
    "Madera",
    "Get Madera’s home permit approved before applying for the business license",
    "https://www.madera.gov/business-building-development/business-economic-development/business-licenses/",
    "After Planning approves it",
  ],
  [
    "Merced",
    "Merced",
    "Check Merced’s minor home occupation certificate or activity-specific review",
    "https://www.cityofmerced.gov/business-and-development/business-licenses/business-license-applications",
    "certificate and business license",
  ],
  [
    "Porterville",
    "Tulare",
    "Submit Porterville’s address-specific home permit with the business license application",
    "https://cms9files.revize.com/PortervilleCA/Finance/H%20O%20P%20APPLICATION.pdf",
    "same location",
  ],
  [
    "Hanford",
    "Kings",
    "Get Hanford’s Home Occupation Permit approved before applying for the business license",
    "https://www.cityofhanfordca.com/194/Business-License",
    "before applying for the business license",
  ],
  [
    "Los Banos",
    "Merced",
    "Use the Los Banos Home Occupation Business License application",
    "https://losbanos.org/business-licenses/",
    "different instructions",
  ],
  [
    "Atwater",
    "Merced",
    "File Atwater’s Home Occupation Permit materials with Planning",
    "https://www.atwater.org/wp-content/uploads/2025/03/Business-License-Application.pdf",
    "one home occupation permit per resident",
  ],
  [
    "Chowchilla",
    "Madera",
    "Include the Home Occupation Permit in Chowchilla’s in-city home business filing",
    "https://cityofchowchilla.org/285/City-Business-License",
    "may not start",
  ],
  [
    "Tulare",
    "Tulare",
    "Get Tulare’s home permit approved before business license issuance",
    "https://codelibrary.amlegal.com/codes/tulare/latest/tulare_ca/0-0-0-43701",
    "separate business license",
  ],
] as const;
describe("California city home-business pathways (batch 196)", () => {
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
