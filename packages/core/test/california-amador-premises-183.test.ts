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
    "Jackson",
    "Amador",
    true,
    "home_occupation",
    "Check Jackson’s home occupation exemption and permit paths",
    "https://ecode360.com/44232965",
  ],
  [
    "Jackson",
    "Amador",
    false,
    "zoning",
    "Clear Jackson land-use conditions before construction or occupancy",
    "https://ecode360.com/44233221",
  ],
  [
    "Sutter Creek",
    "Amador",
    true,
    "home_occupation",
    "Apply for Sutter Creek’s separate Home Occupation Permit",
    "https://www.cityofsuttercreek.org/media/521#page=2",
  ],
  [
    "Sutter Creek",
    "Amador",
    false,
    "zoning",
    "Check Sutter Creek site plan approval for proposed commercial construction",
    "https://www.cityofsuttercreek.org/media/536#page=4",
  ],
  [
    "Plymouth",
    "Amador",
    true,
    "home_occupation",
    "Obtain Plymouth’s Home Occupation Permit before the business license",
    "https://ecode360.com/42836571",
  ],
  [
    "Plymouth",
    "Amador",
    false,
    "zoning",
    "Check Plymouth zoning clearance for a commercial business license",
    "https://ecode360.com/42836571",
  ],
  [
    "Corning",
    "Tehama",
    true,
    "home_occupation",
    "Check the Corning home occupation rules",
    "https://storage.googleapis.com/proudcity/corningca/2021/03/d5d7bf21-city-of-corning-business-license-application.pdf#page=1",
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
describe("Amador cities and Corning premises approvals (batch 183)", () => {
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

  it("directs home occupations on confirmed unincorporated parcels to Amador County Planning", () => {
    const p = { ...profile("Jackson", "Amador", true), inUnincorporatedArea: true };
    const title = "Check the home occupation permit (Amador County)";
    const item = get(p, title);
    expect(item).toMatchObject({ jurisdiction: "county", obligationType: "home_occupation" });
    expect(item?.description).toContain("a plot plan");
    expect(get({ ...p, inUnincorporatedArea: false }, title)).toBeUndefined();
  });
  it("calls out the air permit prerequisite for qualifying commercial generators in county projects", () => {
    const p = { ...profile("Jackson", "Amador", false), inUnincorporatedArea: true, naics: "236220" };
    const title = "Check the building permit rules (Amador County)";
    const item = get(p, title);
    expect(item).toMatchObject({ jurisdiction: "county", obligationType: "building_permit" });
    expect(item?.description).toContain("50 horsepower or more");
    expect(item?.description).toContain("before the county issues");
    expect(get({ ...p, inUnincorporatedArea: false }, title)).toBeUndefined();
  });
});
