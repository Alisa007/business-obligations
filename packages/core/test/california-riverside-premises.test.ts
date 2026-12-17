import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-riverside-premises-177.test.ts
{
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
      "https://www.eastvale.gov/Faq.aspx?TID=17",
    ],
    [
      "Eastvale",
      false,
      "certificate_of_occupancy",
      "Check Eastvale’s certificate of occupancy for a new commercial use",
      "https://www.eastvale.gov/35/Business",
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
      "https://menifee.ca.gov/m/faq?cat=28",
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
}

// california-riverside-premises-178.test.ts
{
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
}

// california-riverside-premises-179.test.ts
{
  const date = "2026-12-13";
  type Row = readonly [city: string, home: boolean, kind: string, title: string, source: string];
  const rows: readonly Row[] = [
    [
      "Canyon Lake",
      true,
      "home_occupation",
      "Use Canyon Lake’s home occupation packet for a residential business",
      "https://www.canyonlakeca.gov/vertical/Sites/%7B914485A7-E93B-4BFA-A369-593050FBB784%7D/uploads/Home_Occupation_BL_App._2024.pdf",
    ],
    [
      "Canyon Lake",
      false,
      "certificate_of_occupancy",
      "Include Canyon Lake’s commercial plot plan and verify occupancy",
      "https://www.canyonlakeca.gov/vertical/Sites/%7B914485A7-E93B-4BFA-A369-593050FBB784%7D/uploads/Commercial_BL_App._2024.pdf",
    ],
    [
      "Murrieta",
      true,
      "home_occupation",
      "Get Murrieta’s home occupation permit before the business license",
      "https://www.murrietaca.gov/DocumentCenter/View/3402/Home-Occupation-Permit-HOP-Form-with-Development-Code",
    ],
    [
      "Murrieta",
      false,
      "certificate_of_occupancy",
      "Verify Murrieta’s commercial zoning and occupancy before licensing the site",
      "https://www.murrietaca.gov/DocumentCenter/View/1862/Business-License-Requirements",
    ],
    [
      "Temecula",
      true,
      "home_occupation",
      "Submit Temecula’s Home Occupation Form with the business license application",
      "https://www.temeculaca.gov/640/Business-License-Instructions",
    ],
    [
      "Temecula",
      false,
      "certificate_of_occupancy",
      "Check Temecula’s Certificate of Occupancy for commercial openings and tenancy changes",
      "https://www.temeculaca.gov/640/Business-License-Instructions",
    ],
    [
      "Riverside",
      false,
      "certificate_of_occupancy",
      "Follow Riverside’s commercial new-tenant occupancy process",
      "https://riversideca.gov/cedd/sites/riversideca.gov.cedd/files/pdf/building/forms_handouts/Forms/142_NEW%20TENANT%20CERTIFICATE%20OF%20OCCUPANCY%20REQUESTS_V1.0.pdf",
    ],
    [
      "Wildomar",
      true,
      "home_occupation",
      "Obtain Wildomar’s home-based business permit and city registration",
      "https://ecode360.com/47202992",
    ],
    [
      "Palm Springs",
      false,
      "zoning",
      "Complete Palm Springs zoning review and fire inspection for a commercial license",
      "https://www.palmspringsca.gov/home/showpublisheddocument/92383/638924899221170000",
    ],
    [
      "Desert Hot Springs",
      true,
      "home_occupation",
      "Check the Desert Hot Springs home occupation rules",
      "https://ecode360.com/43993844",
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
  describe("Riverside County city premises licensing (batch 179)", () => {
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

    it("retains the actual construction and no-construction pathways for a Riverside tenant", () => {
      const item = get(
        profile("Riverside", false),
        "Follow Riverside’s commercial new-tenant occupancy process",
      );
      expect(item?.description).toContain("no-construction occupancy form");
      expect(item?.description).toContain("change of use instead require construction plans");
    });

    it("does not treat the home permit as the same step as Wildomar business registration", () => {
      const item = get(
        profile("Wildomar", true),
        "Obtain Wildomar’s home-based business permit and city registration",
      );
      expect(item?.description).toContain("concurrent business registration");
      expect(item?.description).toContain("written permission");
    });
  });
}
