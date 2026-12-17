import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
type Row = readonly [city: string, home: boolean, kind: string, title: string, source: string];
const rows: readonly Row[] = [
  [
    "Corona",
    true,
    "home_occupation",
    "Check Corona’s zoning standards for a home-based business",
    "https://codelibrary.amlegal.com/codes/corona/latest/corona_ca/0-0-0-54809",
  ],
  [
    "Corona",
    false,
    "zoning",
    "Get Corona’s site approval before opening a commercial location",
    "https://www.coronaca.gov/departments/finance/business-license-information",
  ],
  [
    "Jurupa Valley",
    true,
    "home_occupation",
    "Check the Jurupa Valley home occupation permit",
    "https://www.jurupavalley.org/318/Home-Occupation-Permit",
  ],
  [
    "Jurupa Valley",
    false,
    "certificate_of_occupancy",
    "Check Jurupa Valley’s final inspection and occupancy approvals",
    "https://www.jurupavalley.org/DocumentCenter/View/2045/CofO_-Policy-GR-2021-Final-10-14-2021",
  ],
  [
    "Lake Elsinore",
    true,
    "home_occupation",
    "Get Lake Elsinore Planning approval for a home-based business",
    "https://www.lake-elsinore.org/388/Business-Licenses",
  ],
  [
    "Lake Elsinore",
    false,
    "certificate_of_occupancy",
    "Follow Lake Elsinore’s zoning and occupancy process for commercial licensing",
    "https://www.lake-elsinore.org/652/Business-License-Application",
  ],
  [
    "Moreno Valley",
    true,
    "home_occupation",
    "Get Moreno Valley’s home occupation permit for a residential business",
    "https://moval.org/cdd/services/svc-biz-license.html",
  ],
  [
    "Moreno Valley",
    false,
    "certificate_of_occupancy",
    "Get Moreno Valley’s certificate of occupancy for commercial premises",
    "https://moval.org/cdd/services/svc-biz-license.html",
  ],
  [
    "Norco",
    true,
    "home_occupation",
    "Submit Norco’s home occupation questionnaire for a residential business",
    "https://www.norco.ca.us/departments/finance/business-license",
  ],
  [
    "Norco",
    false,
    "certificate_of_occupancy",
    "Verify Norco’s commercial site use and occupancy before opening",
    "https://www.norco.ca.us/departments/finance/business-license",
  ],
];
const profile = (city: string, home: boolean): BusinessProfile => ({
  state: "CA",
  county: "Riverside",
  city,
  homeBased: home,
  entityType: "llc",
  naics: "541511",
});
const get = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf: date }).items.find((x) => x.title === title);
describe("Riverside County city premises licensing (batch 178)", () => {
  it.each(rows)(
    "limits %s guidance to the correct premises and jurisdiction",
    (city, home, kind, title, source) => {
      const p = profile(city, home);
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

  it.each(rows.filter(([, home]) => home))(
    "keeps %s home licensing guidance off a confirmed family child care profile",
    (city, _home, _kind, title) => {
      const p: BusinessProfile = {
        state: "CA",
        county: "Riverside",
        city,
        homeBased: true,
        entityType: "llc",
        industry: "childcare",
        activities: ["family-child-care-home"],
      };
      expect(get(p, title)).toBeUndefined();
    },
  );

  it("keeps Jurupa Valley’s zoning caveat and existing home permit separate from registration", () => {
    const item = get(profile("Jurupa Valley", true), "Check the Jurupa Valley home occupation permit");
    expect(item?.description).toContain("R-3 and R-6");
    expect(item?.description).toContain("Business registration is a separate step");
  });

  it("preserves the required commercial inspection sequence in Lake Elsinore", () => {
    const item = get(
      profile("Lake Elsinore", false),
      "Follow Lake Elsinore’s zoning and occupancy process for commercial licensing",
    );
    expect(item?.description).toContain("fire inspection before the building inspection");
  });
});
