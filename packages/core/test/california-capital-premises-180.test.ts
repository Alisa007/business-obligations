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
    "Rancho Cordova",
    "Sacramento",
    true,
    "home_occupation",
    "Obtain Rancho Cordova zoning certification for a home occupation",
    "https://ecode360.com/47923896",
  ],
  [
    "Rancho Cordova",
    "Sacramento",
    false,
    "certificate_of_occupancy",
    "Get Rancho Cordova Building and Safety occupancy approval for a new commercial business",
    "https://www.cityofranchocordova.org/home/showpublisheddocument/18175/638727010151500000#page=9",
  ],
  [
    "Rocklin",
    "Placer",
    true,
    "home_occupation",
    "Submit Rocklin’s Home Business Permit for a residential location",
    "https://www.rocklin.ca.us/sites/main/files/file-attachments/business_license_frequently_asked_questions_0.pdf",
  ],
  [
    "Rocklin",
    "Placer",
    false,
    "certificate_of_occupancy",
    "Verify the Certificate of Occupancy for a Rocklin commercial building",
    "https://www.rocklin.ca.us/sites/main/files/file-attachments/business_license_frequently_asked_questions_0.pdf",
  ],
  [
    "Galt",
    "Sacramento",
    false,
    "certificate_of_occupancy",
    "Check Galt’s non-construction occupancy process for a new commercial tenant",
    "https://www.cityofgalt.org/home/showpublisheddocument/42057/639032224581930000#page=1",
  ],
  [
    "Folsom",
    "Sacramento",
    true,
    "home_occupation",
    "Obtain Folsom’s address-specific Home Occupation Permit",
    "https://ecode360.com/51047061",
  ],
  [
    "Citrus Heights",
    "Sacramento",
    true,
    "home_occupation",
    "Check the Citrus Heights home occupation permit",
    "https://citrusheights.net/184/Business-Licenses",
  ],
  [
    "Citrus Heights",
    "Sacramento",
    false,
    "zoning",
    "Check Citrus Heights zoning and change-of-use review before committing to a commercial site",
    "https://citrusheights.net/184/Business-Licenses",
  ],
  [
    "West Sacramento",
    "Yolo",
    true,
    "home_occupation",
    "Use West Sacramento’s home occupation license and current residential standards",
    "https://ecode360.com/43206973",
  ],
  [
    "West Sacramento",
    "Yolo",
    false,
    "zoning",
    "Verify West Sacramento’s commercial site zoning and any separate building approval",
    "https://www.cityofwestsacramento.org/government/departments/community-development/business-licenses/business-license-applications/-fsiteid-1",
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
describe("Sacramento-area city premises licensing (batch 180)", () => {
  it.each(rows)(
    "limits %s guidance to the correct premises and jurisdiction",
    (city, county, home, kind, title, source) => {
      const p = profile(city, county, home);
      const item = get(p, title);
      expect(item).toMatchObject({
        jurisdiction: "city",
        obligationType: kind,
        kind: "prompt",
        provenance: { checkedOn: date },
      });
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(get({ ...p, city: "Sacramento" }, title)).toBeUndefined();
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

  it("does not treat Galt’s no-construction path as permission to change use", () => {
    const title = "Check Galt’s non-construction occupancy process for a new commercial tenant";
    const p = profile("Galt", "Sacramento", false);
    expect(get(p, title)?.description).toContain("the same approved occupancy");
    expect(get(p, title)?.description).toContain("tenant-improvement");
  });

  it("retains West Sacramento’s current floor-area rule rather than the older form’s limit", () => {
    const title = "Use West Sacramento’s home occupation license and current residential standards";
    const p = profile("West Sacramento", "Yolo", true);
    expect(get(p, title)?.description).toContain("25 percent");
  });

  it("replaces the Citrus Heights placeholder instead of showing it alongside another city rule", () => {
    const p = profile("Citrus Heights", "Sacramento", true);
    const items = evaluate(p, { asOf: date }).items.filter(
      (x) => x.jurisdiction === "city" && x.obligationType === "home_occupation",
    );
    expect(items).toHaveLength(1);
    expect(items[0]?.description).toContain("inside the city’s online business license application");
  });
});
