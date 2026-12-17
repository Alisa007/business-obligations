import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "El Centro",
    "Imperial",
    "Attach El Centro’s Planning supplement to the home-business license application",
    "https://www.cityofelcentro.org/DocumentCenter/View/319/Business-License-Application-Packet-PDF",
    "For an El Centro home business, sign the Planning Department",
  ],
  [
    "Brawley",
    "Imperial",
    "Apply to Brawley Planning for the home occupation permit",
    "https://www.brawley-ca.gov/assets/planning/zoning_and_ordinances/brawley-zoning-ordinance.pdf#page=114",
    "For a covered business at a Brawley residence, file the home",
  ],
  [
    "Calexico",
    "Imperial",
    "Obtain Calexico’s Planning permit before operating a home business",
    "https://www.calexico.ca.gov/vertical/sites/%7B342ED706-1EBB-4FDE-BD1E-9543BAD44C09%7D/uploads/Home_Occupancy_Application.pdf",
    "Submit Calexico’s Home Occupation application for a covered ",
  ],
  [
    "Imperial",
    "Imperial",
    "Check Imperial’s home occupancy fee on the initial business license",
    "https://www.imperial.ca.gov/283/Business-License",
    "For a covered business operated from a City of Imperial resi",
  ],
  [
    "Firebaugh",
    "Fresno",
    "Use Firebaugh’s Finance filing for a home business",
    "https://ecode360.com/35140968",
    "For a covered business based in a Firebaugh residence, apply",
  ],
  [
    "Coalinga",
    "Fresno",
    "File Coalinga’s home occupation permit and business license applications",
    "https://www.coalinga.com/312/Licenses-Permits-Taxes",
    "For a covered operation at a Coalinga residence, get the cit",
  ],
  [
    "Avenal",
    "Kings",
    "Check Avenal’s home occupation permit before starting",
    "https://www.cityofavenal.gov/DocumentCenter/View/3940/PDF-Exhibit-A---Zoning-Ordinance#page=278",
    "For a home business in Avenal, review the city’s home occupa",
  ],
  [
    "Dos Palos",
    "Merced",
    "Apply for the Dos Palos home occupation permit with your business license",
    "https://www.dospalos.gov/departments/community/business-licensing",
    "If the residence where you operate is inside Dos Palos, use ",
  ],
  [
    "Pacifica",
    "San Mateo",
    "Apply for Pacifica’s home occupation permit with your business license",
    "https://www.cityofpacifica.org/departments/community-development/business-information-page",
    "For a covered business in a Pacifica residence, request the ",
  ],
] as const;
describe("California city home-business pathways (batch 198)", () => {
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

describe("Alhambra explicit home kitchen", () => {
  const p: BusinessProfile = {
    state: "CA",
    county: "Los Angeles",
    city: "Alhambra",
    entityType: "llc",
    homeBased: true,
  };
  const oldTitle = "Apply for Alhambra's home occupation permit";
  const newTitle = "Use the county health permit path for an Alhambra microenterprise home kitchen";
  const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
  it.each(["mehko", "home-kitchen"] as const)(
    "keeps county health guidance and excludes the city operating permit for %s",
    (activity) => {
      const profile: BusinessProfile = { ...p, activities: [activity] };
      const list = items(profile);
      expect(list.some((i) => i.title === oldTitle)).toBe(false);
      const guidance = list.find((i) => i.title === newTitle);
      expect(guidance).toBeDefined();
      expect(list.find((i) => i.ruleId === "local.home-occupation")?.preemptedBy).toBe(guidance?.id);
      expect(guidance?.description).toContain("Los Angeles County public health permit");
      expect(JSON.stringify(guidance)).toContain("publichealth.lacounty.gov");
      expect(list.some((i) => i.ruleId === "industry.california-home-food")).toBe(true);
      expect(localizeText(guidance?.title ?? "", es)).not.toBe(guidance?.title);
      expect(
        buildCalendar(profile, { from: date, to: "2028-01-01" }).events.some(
          (e) => e.title === oldTitle || e.title === newTitle,
        ),
      ).toBe(false);
      expect(items({ ...profile, inUnincorporatedArea: true }).some((i) => i.title === newTitle)).toBe(false);
    },
  );
  it("does not infer the exemption for ordinary, unspecified-food, or cottage food profiles", () => {
    for (const profile of [
      p,
      { ...p, foodService: true },
      { ...p, activities: ["cottage-food"] as NonNullable<BusinessProfile["activities"]> },
    ]) {
      expect(items(profile).some((i) => i.title === oldTitle)).toBe(true);
      expect(items(profile).some((i) => i.title === newTitle)).toBe(false);
    }
  });
});
