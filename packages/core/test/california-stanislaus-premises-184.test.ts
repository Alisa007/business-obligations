import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
type Row = readonly [
  city: string,
  county: string,
  home: boolean,
  kind: string,
  title: string,
  source: string,
];
const rows: readonly Row[] = [
  [
    "Angels Camp",
    "Calaveras",
    true,
    "home_occupation",
    "Check Angels Camp’s residential home occupation standards",
    "https://ecode360.com/50733407",
  ],
  [
    "Angels Camp",
    "Calaveras",
    false,
    "certificate_of_occupancy",
    "Get an Angels Camp occupancy certificate after a commercial tenant or use change",
    "https://ecode360.com/50733507",
  ],
  [
    "Oakdale",
    "Stanislaus",
    true,
    "home_occupation",
    "Get Oakdale’s home occupation approval before the city business license",
    "https://ecode360.com/35225322",
  ],
  [
    "Turlock",
    "Stanislaus",
    true,
    "home_occupation",
    "Obtain Turlock’s address-specific Home Occupation Permit",
    "https://www.cityofturlock.org/doingbusinessinturlock/permits/homebasedbusiness.asp",
  ],
  [
    "Turlock",
    "Stanislaus",
    false,
    "certificate_of_occupancy",
    "Schedule a Turlock commercial occupancy inspection for a move or ownership change",
    "https://cityofturlock.org/buildinginturlock/buildingsafety/",
  ],
  [
    "Ceres",
    "Stanislaus",
    true,
    "home_occupation",
    "Submit the Ceres home occupation form before city license issuance",
    "https://www.ceres.gov/195/Permit-Forms",
  ],
  [
    "Patterson",
    "Stanislaus",
    true,
    "home_occupation",
    "Apply for Patterson’s Home Occupation Use Permit with operating details",
    "https://www.pattersonca.gov/DocumentCenter/View/13468/Home-Occupation-Use-Permit-Bus-License-2026-Final-PDF?bidId=#page=1",
  ],
  [
    "Patterson",
    "Stanislaus",
    false,
    "zoning",
    "Complete Patterson’s zoning review and pre-opening inspections for a commercial license",
    "https://www.pattersonca.gov/163/Business-Licenses",
  ],
  [
    "Modesto",
    "Stanislaus",
    true,
    "home_occupation",
    "Include Modesto’s Home Business Agreement with the home license application",
    "https://www.modestogov.com/244/Home-Business",
  ],
  [
    "Modesto",
    "Stanislaus",
    false,
    "zoning",
    "Check Modesto zoning and fire requirements for a permanent commercial location",
    "https://permits.modestogov.com/928/New-Businesses",
  ],
];
const profile = (city: string, county: string, home: boolean): BusinessProfile => ({
  state: "CA",
  county,
  city,
  homeBased: home,
  entityType: "llc",
  naics: "541511",
});
const get = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((x) => x.title === title);
describe("Stanislaus and Angels Camp premises approvals (batch 184)", () => {
  it.each(rows)(
    "limits %s guidance to the correct premises and jurisdiction",
    (city, county, home, kind, title, source) => {
      const p = profile(city, county, home);
      const item = get(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: kind,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(get({ ...p, city: "Banning" }, title)).toBeUndefined();
      expect(get({ ...p, homeBased: !home }, title)).toBeUndefined();
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    },
  );

  it.each(rows.filter(([, , home]) => home))(
    "keeps %s home licensing guidance off a confirmed family child care profile",
    (city, county, _home, _kind, title) => {
      const p: BusinessProfile = {
        state: "CA",
        county,
        city,
        homeBased: true,
        entityType: "llc",
        industry: "childcare",
        activities: ["family-child-care-home"],
      };
      expect(get(p, title)).toBeUndefined();
    },
  );

  it("does not exempt a temporary shop from Angels Camp’s occupancy certificate", () => {
    const p = profile("Angels Camp", "Calaveras", false);
    const title = "Get an Angels Camp occupancy certificate after a commercial tenant or use change";
    expect(get(p, title)?.description).toContain("pop-up shops");
  });

  it("describes both the Turlock move and change-of-ownership triggers", () => {
    const p = profile("Turlock", "Stanislaus", false);
    const title = "Schedule a Turlock commercial occupancy inspection for a move or ownership change";
    expect(get(p, title)?.description).toContain("moves into a new location or changes ownership");
  });
});
