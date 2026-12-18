import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

{
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Hillsborough",
        "San Mateo",
        "Check Hillsborough’s home business permit",
        "https://www.hillsborough.net/FAQ/Topic?mobile=ON&topic=23",
        "city",
        "",
      ],
      [
        "Monte Sereno",
        "Santa Clara",
        "Check Monte Sereno’s qualifying home occupation exception",
        "https://montesereno.org/DocumentCenter/View/643/Home-Occupation-Regulations#page=1",
        "city",
        "",
      ],
      [
        "Morgan Hill",
        "Santa Clara",
        "Use Morgan Hill’s home occupation license application pathway",
        "https://www.morganhill.ca.gov/DocumentCenter/View/40641/Business-License-Application-PDF#page=1",
        "city",
        "",
      ],
      [
        "Sebastopol",
        "Sonoma",
        "Complete Sebastopol’s home business questions and site plan",
        "https://sebastopol.progressivecloud.net/blwebapplication/",
        "city",
        "",
      ],
      [
        "Healdsburg",
        "Sonoma",
        "Check Healdsburg’s zoning standards for a home business",
        "https://healdsburg.gov/DocumentCenter/View/850/Home-Occupations-Home-Based-Businesses-PDF#page=1",
        "city",
        "",
      ],
      [
        "Fortuna",
        "Humboldt",
        "Check Fortuna’s standards for a residential accessory business",
        "https://ecode360.com/50107825",
        "city",
        "",
      ],
      [
        "Fort Bragg",
        "Mendocino",
        "Check Fort Bragg’s zoning standards for a home business",
        "https://www.fortbraggca.gov/services/doing_business/new_business_city_requirements.php",
        "city",
        "",
      ],
      [
        "Kelseyville",
        "Lake",
        "Check Lake County’s parcel-specific home occupation standards",
        "https://tax.lakecountyca.gov/577/Zoning-Permits",
        "county",
        "Lakeport",
      ],
      [
        "Guerneville",
        "Sonoma",
        "Check Permit Sonoma’s home occupation zoning pathway",
        "https://library.municode.com/ca/sonoma_county/codes/code_of_ordinances?nodeId=CH26CCOZOREDI_ARTIINGE_S26C-8CODIEN",
        "county",
        "Santa Rosa",
      ],
      [
        "Mendocino",
        "Mendocino",
        "Use Mendocino County’s home occupation business-license checklist",
        "https://www.mendocinocounty.gov/All-Departments/Planning-And-Building-Services/Planning",
        "county",
        "Ukiah",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)(
        "routes a covered home business in %s",
        (city, county, title, source, jurisdiction, incorporatedCity) => {
          const isCounty = jurisdiction === "county";
          const p: BusinessProfile = {
            state: "CA",
            county,
            city,
            homeBased: true,
            entityType: "llc",
            inUnincorporatedArea: isCounty,
          };
          const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
          const own = items(p).filter(
            (x) => x.jurisdiction === jurisdiction && x.obligationType === "home_occupation",
          );
          expect(own).toHaveLength(1);
          expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
          expect(JSON.stringify(own[0])).toContain(source);
          expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
          expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
          expect(
            items({ ...p, city: incorporatedCity || city, inUnincorporatedArea: !isCounty }).some(
              (x) => x.title === title,
            ),
          ).toBe(false);
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
            false,
          );
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-207.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Shasta Lake",
        "Shasta",
        "Submit Shasta Lake’s home occupation application and affidavit",
        "https://www.cityofshastalake.gov/762/Business-Licenses",
        "city",
        "",
      ],
      [
        "Oroville",
        "Butte",
        "Submit Oroville’s home occupation and occupancy documents together",
        "https://www.orovilleca.gov/358/Home-Occupations",
        "city",
        "",
      ],
      [
        "Kingsburg",
        "Fresno",
        "Apply first for Kingsburg’s home occupation permit",
        "https://www.cityofkingsburg-ca.gov/DocumentCenter/View/82/Business-License-Guidelines-PDF#page=1",
        "city",
        "",
      ],
      [
        "Etna",
        "Siskiyou",
        "Check Etna’s City Clerk route for a home occupation permit",
        "https://ecode360.com/50325535",
        "city",
        "",
      ],
      [
        "Orland",
        "Glenn",
        "Use Orland’s Home Occupation Use Permit application",
        "https://www.cityoforland.com/wp-content/uploads/2021/06/Home-Occupation-Permit-Application-and-Instructions.pdf#page=1",
        "city",
        "",
      ],
      [
        "Biggs",
        "Butte",
        "Check the separate Biggs permit for a home business",
        "https://www.biggs-ca.gov/City-Services/Building--Planning/FAQs/",
        "city",
        "",
      ],
      [
        "Willows",
        "Glenn",
        "Check the Willows use permit before starting a home occupation",
        "https://ecode360.com/50401909",
        "city",
        "",
      ],
      [
        "Yreka",
        "Siskiyou",
        "Meet with Yreka Planning before submitting a home occupation permit",
        "https://ci.yreka.ca.us/361/Home-Occupation-Permits",
        "city",
        "",
      ],
      [
        "Magalia",
        "Butte",
        "Check Butte County’s home occupation permit for an unincorporated address",
        "https://www.buttecounty.net/207/Business-Licenses-Permits",
        "county",
        "Oroville",
      ],
      [
        "Lockeford",
        "San Joaquin",
        "Use San Joaquin County’s home occupation license category",
        "https://permits.sjgov.org/Departments/Community-Development/Planning-Division/FAQs",
        "county",
        "Stockton",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)(
        "routes a covered home business in %s",
        (city, county, title, source, jurisdiction, incorporatedCity) => {
          const isCounty = jurisdiction === "county";
          const p: BusinessProfile = {
            state: "CA",
            county,
            city,
            homeBased: true,
            entityType: "llc",
            inUnincorporatedArea: isCounty,
          };
          const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
          const own = items(p).filter(
            (x) => x.jurisdiction === jurisdiction && x.obligationType === "home_occupation",
          );
          expect(own).toHaveLength(1);
          expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
          expect(JSON.stringify(own[0])).toContain(source);
          expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
          expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
          expect(
            items({ ...p, city: incorporatedCity || city, inUnincorporatedArea: !isCounty }).some(
              (x) => x.title === title,
            ),
          ).toBe(false);
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
            false,
          );
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-208.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Gridley",
        "Butte",
        "Submit Gridley’s signed home occupation permit application",
        "https://codelibrary.amlegal.com/codes/gridley/latest/gridley_ca/0-0-0-18975",
        "city",
        "",
      ],
      [
        "Anderson",
        "Shasta",
        "Obtain Anderson’s home occupation approval and keep the license current",
        "https://cms3.revize.com/revize/andersoncanew/Ord_No._830%20Home%20Occupation%20Permits.pdf#page=2",
        "city",
        "",
      ],
      [
        "Del Rey Oaks",
        "Monterey",
        "Check Del Rey Oaks’s residential use permit and annual review",
        "https://www.delreyoaks.org/media/10416#page=98",
        "city",
        "",
      ],
      [
        "Colusa",
        "Colusa",
        "Check the City of Colusa’s home occupation permit exception",
        "https://mccmeetingspublic.blob.core.usgovcloudapi.net/colusaca-meet-e9c404deaff04cb4ab66326b48c2c500/ITEM-Attachment-001-e8a62736072d4e0dad911bed9fc4da51.pdf#page=3",
        "city",
        "",
      ],
      [
        "Susanville",
        "Lassen",
        "Check Susanville’s standard or conditional home occupation permit",
        "https://ecode360.com/44219637",
        "city",
        "",
      ],
      [
        "Holtville",
        "Imperial",
        "Check Holtville’s zoning standards for work at a residence",
        "https://ecode360.com/48110313",
        "city",
        "",
      ],
      [
        "La Canada Flintridge",
        "Los Angeles",
        "Apply for La Cañada Flintridge’s home occupation permit",
        "https://www.lcf.ca.gov/wp-content/uploads/2019/08/Home-Occupation-Permit-Applicaiton.pdf#page=1",
        "city",
        "",
      ],
      [
        "Portola Valley",
        "San Mateo",
        "Identify a Portola Valley home occupation on the business license application",
        "https://www.portolavalley.net/home/showpublisheddocument/197/637957445828500000#page=1",
        "city",
        "",
      ],
      [
        "Grimes",
        "Colusa",
        "Check Colusa County’s home occupation permit or registration",
        "https://ecode360.com/50857438",
        "county",
        "Colusa",
      ],
      [
        "Hamilton City",
        "Glenn",
        "Use Glenn County’s home occupation permit packet",
        "https://www.countyofglenn.net/sites/default/files/Home%20Occupation%20Permit%20Application.pdf#page=6",
        "county",
        "Willows",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)(
        "routes a covered home business in %s",
        (city, county, title, source, jurisdiction, incorporatedCity) => {
          const isCounty = jurisdiction === "county";
          const p: BusinessProfile = {
            state: "CA",
            county,
            city,
            homeBased: true,
            entityType: "llc",
            inUnincorporatedArea: isCounty,
          };
          const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
          const own = items(p).filter(
            (x) => x.jurisdiction === jurisdiction && x.obligationType === "home_occupation",
          );
          expect(own).toHaveLength(1);
          expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
          expect(JSON.stringify(own[0])).toContain(source);
          expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
          expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
          expect(
            items({ ...p, city: incorporatedCity || city, inUnincorporatedArea: !isCounty }).some(
              (x) => x.title === title,
            ),
          ).toBe(false);
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
            false,
          );
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-210.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Dunsmuir",
        "Siskiyou",
        "Obtain Dunsmuir’s home occupation permit and business license",
        "https://dunsmuirca.gov/s/City-of-Dunsmuir-Zoning-Code.pdf#page=161",
      ],
      [
        "Isleton",
        "Sacramento",
        "Check Isleton’s home occupation permit before opening",
        "https://www.cityofisleton.com/files/658f6bcc6/City-of-Isleton-Planning-Application-Fees-2_2_.pdf#page=1",
      ],
      [
        "Williams",
        "Colusa",
        "Check Williams’s residential home occupation standards",
        "https://library.municode.com/ca/williams/codes/code_of_ordinances?nodeId=TIT17ZO_CH17.07INRELEST",
      ],
      [
        "Redding",
        "Shasta",
        "Sign Redding’s home occupation affidavit before license issuance",
        "https://cms3.revize.com/revize/redding/Document%20Center/Departments/Development%20Services/Planning/Zoning%20Ordinance/Section%201843110%20Home%20Occup.pdf#page=4",
      ],
      [
        "Marysville",
        "Yuba",
        "Check Marysville’s home occupation review before business registration",
        "https://ecode360.com/48172294",
      ],
      [
        "Taft",
        "Kern",
        "Apply for Taft’s separate home occupancy permit",
        "https://www.cityoftaft.ca.gov/faqs",
      ],
      [
        "Tehachapi",
        "Kern",
        "Use Tehachapi’s home occupation permit pathway",
        "https://tehachapi.hdlgov.com/Home/Home/",
      ],
      [
        "Windsor",
        "Sonoma",
        "Use Windsor’s home occupation permit application",
        "https://www.townofwindsor.ca.gov/1629/Planning-Permit-Center",
      ],
      [
        "Wasco",
        "Kern",
        "Apply for Wasco’s home occupation permit and business license",
        "https://www.cityofwasco.org/208/Planning-Division",
      ],
      [
        "Rosemead",
        "Los Angeles",
        "Use Rosemead’s home-based business license checklist",
        "https://rosemeadca.gov/Documents/Residents/Business/Businesses%20Entrepreneurship/Business%20License%20&%20Registry/BL%20Fees%20.pdf?t=202510201358090",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = {
          state: "CA",
          county,
          city,
          homeBased: true,
          entityType: "llc",
          inUnincorporatedArea: false,
        };
        const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
        const own = items(p).filter(
          (x) => x.jurisdiction === "city" && x.obligationType === "home_occupation",
        );
        expect(own).toHaveLength(1);
        expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
        expect(JSON.stringify(own[0])).toContain(source);
        expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
        expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
        expect(items({ ...p, inUnincorporatedArea: true }).some((x) => x.title === title)).toBe(false);
        expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
          false,
        );
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      });
    });
  } // california-home-occupation-211.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Larkspur",
        "Marin",
        "Submit Larkspur’s Home Occupation Form with the license application",
        "https://www.larkspur.ca.gov/249/Business-License-Information",
      ],
      [
        "Mill Valley",
        "Marin",
        "Apply for Mill Valley’s home occupation permit through Business Licenses",
        "https://www.cityofmillvalley.gov/474/In-Homes",
      ],
      [
        "San Anselmo",
        "Marin",
        "Include San Anselmo’s home occupation application with your license paperwork",
        "https://www.sananselmo.gov/1180/Planning-Forms",
      ],
      [
        "Sausalito",
        "Marin",
        "Select Sausalito’s Home Occupation permit type for a residential business",
        "https://www.sausalito.gov/home/showpublisheddocument/32406/638168190589730000#page=1",
      ],
      [
        "Tiburon",
        "Marin",
        "Obtain Tiburon’s home occupation permit and business license before opening",
        "https://www.townoftiburon.org/DocumentCenter/View/870/Home-Occupation-Application#page=2",
      ],
      [
        "Corte Madera",
        "Marin",
        "Submit Corte Madera’s Home Occupation Form for the proposed business and address",
        "https://cortemadera.hdlgov.com/base64files/BUSINESSLICENSE_FORM_1.pdf#page=1",
      ],
      [
        "Ross",
        "Marin",
        "Get Ross’s home occupation permit before the annual business license",
        "https://www.townofross.org/sites/default/files/fileattachments/planning/page/133/planning_frequently_asked_questions.pdf#page=2",
      ],
      [
        "Huron",
        "Fresno",
        "Obtain Huron’s home occupation permit before the business license",
        "https://library.municode.com/ca/huron/codes/code_of_ordinances?nodeId=TIT17ZO",
      ],
      [
        "Portola",
        "Plumas",
        "File Portola’s dedicated home occupation permit application",
        "https://cityofportola.specialdistrict.org/files/1d2e70429/home_occupation_permit_0.pdf",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = {
          state: "CA",
          county,
          city,
          homeBased: true,
          entityType: "llc",
          inUnincorporatedArea: false,
        };
        const items = (profile: BusinessProfile) => evaluate(profile, { asOf: date }).items;
        const own = items(p).filter(
          (x) => x.jurisdiction === "city" && x.obligationType === "home_occupation",
        );
        expect(own).toHaveLength(1);
        expect(own[0]).toMatchObject({ title, kind: "prompt", frequency: "once" });
        expect(JSON.stringify(own[0])).toContain(source);
        expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
        expect(items({ ...p, homeBased: false }).some((x) => x.title === title)).toBe(false);
        expect(items({ ...p, inUnincorporatedArea: true }).some((x) => x.title === title)).toBe(false);
        expect(items({ ...p, activities: ["family-child-care-home"] }).some((x) => x.title === title)).toBe(
          false,
        );
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      });
    });
    it("keeps Fairfax's home occupation fee guidance on the town license", () => {
      const p: BusinessProfile = {
        state: "CA",
        county: "Marin",
        city: "Fairfax",
        homeBased: true,
        entityType: "llc",
      };
      const license = evaluate(p, { asOf: date }).items.find(
        (x) => x.title === "Obtain and renew a Fairfax business license",
      );
      expect(license?.description).toContain("specific license fee by resolution");
      expect(JSON.stringify(license)).toContain(
        "https://codelibrary.amlegal.com/codes/fairfax/latest/fairfax_ca/0-0-0-1535",
      );
      expect(localizeText(license?.description ?? "", es)).toContain("tarifa de licencia por resolución");
      expect(
        buildCalendar(p, { from: date, to: "2027-02-01" }).events.some((x) => x.title === license?.title),
      ).toBe(true);
    });
  }
}
