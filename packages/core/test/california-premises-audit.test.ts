import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-premises-audit-167.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Monterey Park",
      "Los Angeles",
      "Submit Monterey Park zoning clearance for your new commercial site",
      "zoning",
      "license-only pathway",
    ],
    [
      "Downey",
      "Los Angeles",
      "Use Downey's home occupation business registration path",
      "home_occupation",
      "proof of residence",
    ],
    [
      "La Puente",
      "Los Angeles",
      "Use La Puente's home occupation business permit pathway",
      "home_occupation",
      "Statement of Intended Use",
    ],
    [
      "Whittier",
      "Los Angeles",
      "Get Whittier Planning approval for a home business",
      "home_occupation",
      "as well as",
    ],
    [
      "South El Monte",
      "Los Angeles",
      "Obtain South El Monte occupancy approval for a local commercial site",
      "certificate_of_occupancy",
      "along with",
    ],
    [
      "San Gabriel",
      "Los Angeles",
      "Arrange San Gabriel occupancy clearance and inspection before opening",
      "certificate_of_occupancy",
      "temporary business license",
    ],
    [
      "Pico Rivera",
      "Los Angeles",
      "Get Pico Rivera home occupation approval and the business license",
      "home_occupation",
      "does not take effect",
    ],
    [
      "Montebello",
      "Los Angeles",
      "Check Montebello occupancy approval for a new commercial tenant",
      "certificate_of_occupancy",
      "distinct from",
    ],
    [
      "Duarte",
      "Los Angeles",
      "Obtain Duarte zoning clearance before a new or modified license",
      "zoning",
      "new or modified",
    ],
    [
      "Norwalk",
      "Los Angeles",
      "Complete Norwalk's site reviews before license issuance",
      "zoning",
      "substantial risk",
    ],
  ] as const;
  const get = (profile: BusinessProfile, title: string) =>
    evaluate(profile, { asOf: date }).items.find((item) => item.title === title);
  describe("California premises approvals (batch 167)", () => {
    it.each(rows)(
      "shows the official city workflow for %s",
      (city, county, title, obligationType, detail) => {
        const homeBased = obligationType === "home_occupation";
        const profile: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "541511",
          homeBased,
        };
        const item = get(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(item?.description).toContain(detail);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(get({ ...profile, city: "Los Angeles" }, title)).toBeUndefined();
        expect(get({ ...profile, homeBased: !homeBased }, title)).toBeUndefined();
        expect(get({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(
          buildCalendar(profile, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
        ).toBe(false);
      },
    );
  });
}

// california-premises-audit-168.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Whittier",
      "Los Angeles",
      false,
      "zoning",
      "Get Whittier Planning approval for a commercial business site",
      "https://www.cityofwhittier.org/government/finance/business-license",
    ],
    [
      "Baldwin Park",
      "Los Angeles",
      false,
      "certificate_of_occupancy",
      "Start Baldwin Park occupancy and zoning review for a commercial site",
      "https://www.baldwinpark.com/178/Business-Licenses",
    ],
    [
      "Baldwin Park",
      "Los Angeles",
      true,
      "home_occupation",
      "Use the Baldwin Park home occupation permit pathway",
      "https://www.baldwinpark.com/178/Business-Licenses",
    ],
    [
      "Covina",
      "Los Angeles",
      null,
      "zoning",
      "File Covina zone clearance before applying for the city license",
      "https://covinaca.gov/business/doing-business-with-the-city/licenses/",
    ],
    [
      "Claremont",
      "Los Angeles",
      true,
      "home_occupation",
      "Obtain a Claremont home occupation permit before opening",
      "https://www.claremontca.gov/Business-Development/Business/Business-License/Apply-for-a-Business-License",
    ],
    [
      "San Dimas",
      "Los Angeles",
      true,
      "home_occupation",
      "File the San Dimas home occupation permit with the business license",
      "https://files.sandimasca.gov/departments/administrative_services/finance_division/business_license___related_permits.php",
    ],
    [
      "Chino Hills",
      "San Bernardino",
      false,
      "zoning",
      "Obtain Chino Hills land use clearance before the commercial license",
      "https://www.chinohills.org/36/Business-Licenses",
    ],
    [
      "Chino Hills",
      "San Bernardino",
      true,
      "home_occupation",
      "Obtain the Chino Hills home occupation certificate before licensing",
      "https://www.chinohills.org/36/Business-Licenses",
    ],
    [
      "Upland",
      "San Bernardino",
      false,
      "certificate_of_occupancy",
      "Clear Upland commercial zoning and occupancy before the business license",
      "https://uplandca.gov/HDL%20Submittal%20Instructions%20Revised%20%283%29.pdf?t=202604071425010",
    ],
    [
      "Upland",
      "San Bernardino",
      true,
      "home_occupation",
      "Submit Upland's home occupation application for residential zoning clearance",
      "https://uplandca.gov/HDL%20Submittal%20Instructions%20Revised%20%283%29.pdf?t=202604071425010",
    ],
  ] as const;
  const find = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf: date }).items.find((item) => item.title === title);
  describe("California premises approvals (batch 168)", () => {
    it.each(rows)(
      "checks scope, sources, translation and calendar in %s",
      (city, county, home, obligationType, title, url) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          homeBased: home ?? false,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(url);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(find({ ...p, city: "Los Angeles" }, title)).toBeUndefined();
        expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        if (home !== null) {
          expect(find({ ...p, homeBased: !home }, title)).toBeUndefined();
        } else {
          expect(find({ ...p, homeBased: true }, title)).toBeDefined();
        }
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
}

// california-premises-audit-169.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Claremont",
      "Los Angeles",
      false,
      "zoning",
      "Get the Claremont Business Permit for a commercial location",
      "https://www.claremontca.gov/Business-Development/Business/Business-License/Apply-for-a-Business-License",
    ],
    [
      "La Mirada",
      "Los Angeles",
      false,
      "zoning",
      "Submit La Mirada's Commercial Zoning Review Form",
      "https://hdlprime.cityoflamirada.org/PrimeWeb/Apply/Apply1/BusinessLicense",
    ],
    [
      "La Mirada",
      "Los Angeles",
      true,
      "home_occupation",
      "Use La Mirada's home occupation permit and zoning application",
      "https://www.cityoflamirada.org/home/showpublisheddocument/12064/636494562407500000",
    ],
    [
      "Chino",
      "San Bernardino",
      true,
      "home_occupation",
      "Get Chino Planning's home occupation permit before license issuance",
      "https://cityofchino.org/DocumentCenter/View/1973/Business-License-Information-PDF",
    ],
    [
      "Azusa",
      "Los Angeles",
      true,
      "home_occupation",
      "Get Azusa Planning approval for a home occupation",
      "https://www.azusaca.gov/m/faq?cat=17",
    ],
    [
      "Azusa",
      "Los Angeles",
      false,
      "zoning",
      "Check Azusa Planning approval before your commercial business license is issued",
      "https://www.azusaca.gov/247/Business-Licensing",
    ],
    [
      "Arcadia",
      "Los Angeles",
      true,
      "home_occupation",
      "Obtain the Arcadia home occupation permit and business license",
      "https://www.arcadiaca.gov/government/development_services/business_license/permits_for_businesses/home_occupation_permit.php",
    ],
    [
      "Arcadia",
      "Los Angeles",
      false,
      "zoning",
      "Check Arcadia zoning clearance before a new or modified commercial license",
      "https://www.arcadiaca.gov/government/development_services/business_license/establishing_a_business.php",
    ],
    [
      "West Covina",
      "Los Angeles",
      false,
      "zoning",
      "Verify West Covina zoning for your proposed business address",
      "https://www.westcovina.gov/205/Starting-Your-Own-Business-in-West-Covin",
    ],
    [
      "Diamond Bar",
      "Los Angeles",
      null,
      "zoning",
      "File Diamond Bar zoning clearance for a new or relocated business",
      "https://www.diamondbarca.gov/DocumentCenter/View/11534/Business-License-and-Zoning-Clearance-Application-2026?bidId=",
    ],
  ] as const;
  const find = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf: date }).items.find((item) => item.title === title);
  describe("California premises approvals (batch 169)", () => {
    it.each(rows)(
      "checks scope, sources, translation and calendar in %s",
      (city, county, home, obligationType, title, url) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          homeBased: home ?? false,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(url);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(find({ ...p, city: "Los Angeles" }, title)).toBeUndefined();
        expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        if (home !== null) {
          expect(find({ ...p, homeBased: !home }, title)).toBeUndefined();
        } else {
          expect(find({ ...p, homeBased: true }, title)).toBeDefined();
        }
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
}

// california-premises-audit-170.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Rancho Cucamonga",
      "San Bernardino",
      true,
      "home_occupation",
      "Attach Rancho Cucamonga's home occupation permit application",
      "https://businesslicense.cityofrc.us/Apply/GettingStarted/BusinessLicense",
    ],
    [
      "Fontana",
      "San Bernardino",
      true,
      "home_occupation",
      "Use Fontana's home occupation permit checklist",
      "https://build.fontanaca.gov/DocumentCenter/View/8258/Home-Occupation-Permit-Checklist",
    ],
    [
      "Fontana",
      "San Bernardino",
      false,
      "certificate_of_occupancy",
      "Check Fontana's certificate of occupancy before opening a commercial site",
      "https://seniors.fontanaca.gov/DocumentCenter/View/30821/Application-for-New-Certificate-of-Occupancy-for-Existing-Building-PDF-",
    ],
    [
      "Ontario",
      "San Bernardino",
      true,
      "home_occupation",
      "Submit Ontario's home occupation permit with the business license application",
      "https://www.ontarioca.gov/government/financial-services/business-license/apply-business-license",
    ],
    [
      "Rialto",
      "San Bernardino",
      true,
      "home_occupation",
      "Obtain Rialto's separate home occupation permit and license",
      "https://www.rialtoca.gov/204/Business-Licensing",
    ],
    [
      "Colton",
      "San Bernardino",
      false,
      "certificate_of_occupancy",
      "Obtain Colton's Business Occupancy Permit before commercial licensing",
      "https://www.coltonca.gov/308/Business-License",
    ],
    [
      "Colton",
      "San Bernardino",
      true,
      "home_occupation",
      "Get Colton's Home Occupation Permit as well as the business license",
      "https://www.coltonca.gov/308/Business-License",
    ],
    [
      "Highland",
      "San Bernardino",
      true,
      "home_occupation",
      "Use Highland's Home Occupation license application",
      "https://www.highlandca.gov/185/Business-Licenses",
    ],
    [
      "Highland",
      "San Bernardino",
      false,
      "zoning",
      "Check Highland's occupancy and fire inspections for commercial licensing",
      "https://www.highlandca.gov/185/Business-Licenses",
    ],
    [
      "Redlands",
      "San Bernardino",
      true,
      "home_occupation",
      "Check Redlands' home occupation permit and child care exemption",
      "https://www.redlands.gov/home-occupations-and-child-care-homes/",
    ],
  ] as const;
  const find = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf: date }).items.find((item) => item.title === title);
  describe("California premises approvals (batch 170)", () => {
    it.each(rows)(
      "checks scope, sources, translation and calendar in %s",
      (city, county, home, obligationType, title, url) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          homeBased: home,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(url);
        if (city === "Ontario") {
          expect(item?.description).toContain("first opening");
          expect(item?.penalty?.basis).not.toBe("percent");
        }
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(find({ ...p, city: "Los Angeles" }, title)).toBeUndefined();
        expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(find({ ...p, homeBased: !home }, title)).toBeUndefined();
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
}

// california-premises-audit-171.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Hesperia",
      false,
      "certificate_of_occupancy",
      "Get Hesperia's certificate of occupancy for a commercial or industrial site",
      "https://hesperiaca.gov/129/Business-Center",
    ],
    [
      "Hesperia",
      true,
      "home_occupation",
      "Complete Hesperia's home occupation section on the license form",
      "https://hesperiaca.gov/129/Business-Center",
    ],
    [
      "Loma Linda",
      true,
      "home_occupation",
      "Obtain Loma Linda's Home Occupation Permit",
      "https://www.lomalinda-ca.gov/business/business_licence",
    ],
    [
      "Loma Linda",
      false,
      "zoning",
      "Obtain Loma Linda zoning clearance for a commercial or industrial site",
      "https://www.lomalinda-ca.gov/business/business_licence",
    ],
    [
      "Montclair",
      true,
      "home_occupation",
      "File Montclair's Home Occupation Permit application",
      "https://storage.googleapis.com/proudcity/montclairca/uploads/2021/03/HomeOccupationPermitApplic.pdf",
    ],
    [
      "Grand Terrace",
      true,
      "home_occupation",
      "Submit a floor plan and letter for Grand Terrace's Home Occupation Permit",
      "https://www.grandterrace-ca.gov/business",
    ],
    [
      "Yucca Valley",
      true,
      "home_occupation",
      "Check Yucca Valley's prior review for certain home occupations",
      "https://www.yucca-valley.org/our-town/departments/community-development/planning/applications",
    ],
    [
      "Yucca Valley",
      false,
      "zoning",
      "Check Yucca Valley Land Use Compliance Review before changing a commercial site",
      "https://www.yucca-valley.org/our-town/departments/community-development/planning/applications",
    ],
  ] as const;
  const find = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf: date }).items.find((item) => item.title === title);
  describe("California premises approvals (batch 171)", () => {
    it.each(rows)(
      "checks scope, sources, translation and calendar in %s",
      (city, home, obligationType, title, url) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county: "San Bernardino",
          homeBased: home,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(url);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(find({ ...p, city: "Los Angeles" }, title)).toBeUndefined();
        expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(find({ ...p, homeBased: !home }, title)).toBeUndefined();
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
  describe("corrected registration and county lodging tax", () => {
    const p: BusinessProfile = {
      state: "CA",
      county: "San Bernardino",
      city: "Yucca Valley",
      entityType: "llc",
      naics: "721110",
    };
    it("uses both parts of the Yucca Valley registration exclusion", () => {
      const item = find(p, "Obtain and renew a Yucca Valley business registration certificate");
      expect(item?.description).toContain("both conditions");
      expect(item?.description).toContain("$1,500");
      expect(localizeText(item?.description ?? "", es)).toContain("ambas condiciones");
      expect(JSON.stringify(item)).toContain("0-0-0-1449");
      expect(item?.cost.basis).toBe("varies");
    });
    it("separates unincorporated lodging returns from town filings and avoids a false date", () => {
      const title = "Check San Bernardino County's quarterly lodging tax return";
      expect(find(p, title)).toBeUndefined();
      const outside = { ...p, inUnincorporatedArea: true };
      const item = find(outside, title);
      expect(item).toMatchObject({ jurisdiction: "county", obligationType: "lodging_tax", kind: "prompt" });
      expect(item?.description).toContain("last day of the month");
      expect(item?.description).toContain("file and pay immediately");
      expect(localizeText(item?.description ?? "", es)).toContain("trimestre");
      expect(find({ ...outside, naics: "541511" }, title)).toBeUndefined();
      expect(
        buildCalendar(outside, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
      ).toBe(false);
    });
  });
}
