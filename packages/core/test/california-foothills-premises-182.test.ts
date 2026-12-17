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
    "Loomis",
    "Placer",
    true,
    "home_occupation",
    "Use Loomis’s in-home business license application",
    "https://storage.googleapis.com/proudcity/loomisca/2024/02/in-home-businessapplication-updated-2026-a6cb0325.pdf#page=1",
  ],
  [
    "Grass Valley",
    "Nevada",
    true,
    "home_occupation",
    "File Grass Valley’s home occupation standards form",
    "https://www.cityofgrassvalley.com/sites/main/files/file-attachments/home_occ_standards_for_approval.pdf?1720559468=#page=1",
  ],
  [
    "Grass Valley",
    "Nevada",
    false,
    "certificate_of_occupancy",
    "Check Grass Valley’s occupancy certificate for a new or changed commercial use",
    "https://www.cityofgrassvalley.com/sites/main/files/file-attachments/develeopment_code_2020_smaller.pdf#page=283",
  ],
  [
    "Nevada City",
    "Nevada",
    true,
    "home_occupation",
    "Submit Nevada City’s separate Home Occupation Permit application",
    "https://www.nevadacityca.gov/290/Business-License-Tax",
  ],
  [
    "Nevada City",
    "Nevada",
    false,
    "building_permit",
    "Route Nevada City commercial building permits through the city before the county",
    "https://nevadacityca.gov/213/Forms-Applications",
  ],
  [
    "Truckee",
    "Nevada",
    true,
    "home_occupation",
    "Check Truckee’s home occupation exemption and permit tiers",
    "https://www.townoftruckee.gov/DocumentCenter/View/1024/Home-Occupation-Permit-Information-Sheet-PDF?bidId=#page=1",
  ],
  [
    "Truckee",
    "Nevada",
    false,
    "building_permit",
    "Check Truckee tenant-improvement review for a commercial move or buildout",
    "https://www.townoftruckee.gov/192/Tenant-Improvement",
  ],
  [
    "Sonora",
    "Tuolumne",
    true,
    "home_occupation",
    "Check the Sonora home occupation rules",
    "https://sonoraca.com/business-services/business-license/home-occupation-permit-information/",
  ],
  [
    "Sonora",
    "Tuolumne",
    false,
    "certificate_of_occupancy",
    "Get Sonora’s commercial occupancy permit and inspection",
    "https://sonoraca.com/business-services/business-license/within-city-limits/",
  ],
  [
    "Elk Grove",
    "Sacramento",
    false,
    "zoning",
    "Verify Elk Grove commercial zoning and any use permit before signing a lease",
    "https://elkgrove.gov/departments-and-divisions/business-license",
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
describe("Sierra foothills and Elk Grove premises approvals (batch 182)", () => {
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

  it("distinguishes Truckee’s office exemption and higher-impact review in both town counties", () => {
    const title = "Check Truckee’s home occupation exemption and permit tiers";
    for (const county of ["Nevada", "Placer"]) {
      const item = get(profile("Truckee", county, true), title);
      expect(item?.description).toContain("no customer or delivery trips");
      expect(item?.description).toContain("Minor Use Permit");
    }
  });
  it("does not direct Nevada City applicants to start with the county", () => {
    const title = "Route Nevada City commercial building permits through the city before the county";
    expect(get(profile("Nevada City", "Nevada", false), title)?.description).toContain(
      "apply with the city first",
    );
  });
  it("keeps Sonora’s home permit separate from the possible license exception", () => {
    const item = get(profile("Sonora", "Tuolumne", true), "Check the Sonora home occupation rules");
    expect(item?.description).toContain("exception applies to the business license");
  });
});
