import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-13";
type Row = readonly [city: string, home: boolean, kind: string, title: string, source: string];
const rows: readonly Row[] = [
  [
    "Blythe",
    true,
    "home_occupation",
    "Get Blythe’s home occupancy permit for a residential business",
    "https://www.cityofblythe.ca.gov/34/Business-License",
  ],
  [
    "Blythe",
    false,
    "zoning",
    "Check Blythe zoning and arrange a new-business inspection",
    "https://www.cityofblythe.ca.gov/34/Business-License",
  ],
  [
    "Eastvale",
    true,
    "home_occupation",
    "Check Eastvale’s home occupation standards for business registration",
    "https://www.eastvaleca.gov/home/showdocument?id=13373",
  ],
  [
    "Eastvale",
    false,
    "certificate_of_occupancy",
    "Check Eastvale’s certificate of occupancy for a new commercial use",
    "https://www.eastvaleca.gov/business/grand-opening-checklist",
  ],
  [
    "Indian Wells",
    true,
    "home_occupation",
    "Use Indian Wells’ home occupation business license application",
    "https://www.indianwellsca.gov/how_do_i/business_licenses.php",
  ],
  [
    "Menifee",
    true,
    "home_occupation",
    "Choose the right Menifee home business permit",
    "https://www.cityofmenifee.us/DocumentCenter/View/13660/Home-Occupation",
  ],
  [
    "Perris",
    true,
    "home_occupation",
    "Check Perris’s home occupation rules before using your residence",
    "https://www.cityofperris.org/business/business-licensing",
  ],
  [
    "Perris",
    false,
    "certificate_of_occupancy",
    "Check Perris’s non-construction occupancy process for commercial premises",
    "https://www.cityofperris.org/business/business-licensing",
  ],
  [
    "Rancho Mirage",
    true,
    "home_occupation",
    "Check the Rancho Mirage home occupation rules",
    "https://ranchomirageca.gov/business/doing_business_in_rancho_mirage/home-based_businesses.php",
  ],
  [
    "Rancho Mirage",
    false,
    "certificate_of_occupancy",
    "Start Rancho Mirage’s commercial use and occupancy review before opening",
    "https://ranchomirageca.gov/business/doing_business_in_rancho_mirage/commercial_business.php",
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
describe("Riverside County city premises licensing (batch 177)", () => {
  it.each(rows)(
    "limits %s guidance to the correct premises and jurisdiction",
    (city, home, kind, title, source) => {
      const p = profile(city, home);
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

  it("retains the Rancho Mirage permit fee and approval sequence", () => {
    const item = get(profile("Rancho Mirage", true), "Check the Rancho Mirage home occupation rules");
    expect(item?.description).toContain("before applying and paying for the business license");
    expect(item?.cost).toMatchObject({ amount: 53 });
  });

  it("does not conflate the Indian Wells home application with a second license", () => {
    expect(
      get(profile("Indian Wells", true), "Use Indian Wells’ home occupation business license application")
        ?.description,
    ).toContain("not a second generic license");
  });
});
