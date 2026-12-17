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
    "Sacramento",
    "Sacramento",
    true,
    "home_occupation",
    "File Sacramento’s Home Occupation Permit with the Business Operations Tax application",
    "https://www.cityofsacramento.gov/finance/revenue/business-operations-tax",
  ],
  [
    "Davis",
    "Yolo",
    true,
    "home_occupation",
    "Get Davis zoning approval for an in-home business",
    "https://www.cityofdavis.org/home/showpublisheddocument/21077/639123698365570000#page=6",
  ],
  [
    "Davis",
    "Yolo",
    false,
    "zoning",
    "Get Davis commercial zoning approval before starting at the site",
    "https://www.cityofdavis.org/home/showpublisheddocument/21696/639135779911070000#page=5",
  ],
  [
    "Lincoln",
    "Placer",
    true,
    "home_occupation",
    "Submit Lincoln’s Home Occupation Clearance form",
    "https://media-001-us.cdn.govstack.com/lincolnca-003-us/media/srvii1lj/home-occupation-application-fillable-form.pdf",
  ],
  [
    "Lincoln",
    "Placer",
    false,
    "zoning",
    "Check Lincoln’s clearances for a business opening in a new commercial building",
    "https://www.lincolnca.gov/business-and-development/business-licenses-and-registration/",
  ],
  [
    "Roseville",
    "Placer",
    true,
    "home_occupation",
    "Get Roseville’s Home Occupation Clearance and check visitor rules",
    "https://www.roseville.ca.us/UserFiles/Servers/Server_7964838/File/Government/Departments/Finance/Licensing/Business/Permitting_BusinessLicenseHandbook.pdf#page=7",
  ],
  [
    "Woodland",
    "Yolo",
    true,
    "home_occupation",
    "Complete Woodland’s home occupation zoning clearance with business registration",
    "https://www.cityofwoodland.gov/DocumentCenter/View/654/Criteria-for-Home-Occupations-and-Cottage-Food-Operations-PDF?bidId=",
  ],
  [
    "Winters",
    "Yolo",
    true,
    "home_occupation",
    "Get the separate Winters Home Occupation Permit",
    "https://www.cityofwinters.org/366/Planning-Forms",
  ],
  [
    "Placerville",
    "El Dorado",
    true,
    "home_occupation",
    "Include Placerville’s Home Occupation Form with the business tax application",
    "https://www.cityofplacerville.org/business-license",
  ],
  [
    "Placerville",
    "El Dorado",
    false,
    "zoning",
    "Get Placerville Planning and Fire approval for a commercial business location",
    "https://www.cityofplacerville.org/media/Finance/Business/Business-License-Application-2026-as-of-03-11-26-fillable.pdf#page=1",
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
describe("Sacramento and foothills city premises licensing (batch 181)", () => {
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

  it("does not imply the Lincoln new-building list applies to every commercial site", () => {
    const p = profile("Lincoln", "Placer", false);
    const title = "Check Lincoln’s clearances for a business opening in a new commercial building";
    expect(get(p, title)?.description).toContain("newly built commercial building");
    expect(get(p, title)?.description).toContain("For an existing building");
  });

  it("keeps Woodland’s written rental permission in the license submission", () => {
    const p = profile("Woodland", "Yolo", true);
    const title = "Complete Woodland’s home occupation zoning clearance with business registration";
    expect(get(p, title)?.description).toContain(
      "written property-owner approval with the license application",
    );
  });

  it("keeps Davis’s zoning approvals separate from the license in both premises scenarios", () => {
    const homeTitle = "Get Davis zoning approval for an in-home business";
    const commercialTitle = "Get Davis commercial zoning approval before starting at the site";
    expect(get(profile("Davis", "Yolo", true), homeTitle)?.description).toContain("in-home zoning permit");
    expect(get(profile("Davis", "Yolo", false), commercialTitle)?.description).toContain(
      "commercial zoning permit",
    );
  });
});
