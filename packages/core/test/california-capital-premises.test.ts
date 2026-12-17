import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-capital-premises-180.test.ts
{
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
      "https://www.rocklin.ca.gov/DocumentCenter/View/1549",
    ],
    [
      "Rocklin",
      "Placer",
      false,
      "certificate_of_occupancy",
      "Verify the Certificate of Occupancy for a Rocklin commercial building",
      "https://www.rocklin.ca.gov/DocumentCenter/View/460",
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
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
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
}

// california-capital-premises-181.test.ts
{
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
}
