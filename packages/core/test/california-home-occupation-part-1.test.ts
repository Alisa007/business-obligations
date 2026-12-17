import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const date = "2026-12-13";
    const rows = [
      [
        "Alameda",
        "Alameda",
        "Get Alameda’s Home Occupation Permit before applying for the business license",
        "https://www.alamedaca.gov/Departments/Planning-Building-and-Transportation/Planning-Division",
      ],
      [
        "El Cerrito",
        "Contra Costa",
        "Submit El Cerrito’s Home Occupation Permit with the business license application",
        "https://www.elcerrito.gov/151/Business-Licenses",
      ],
      [
        "San Mateo",
        "San Mateo",
        "Obtain San Mateo’s Home Occupation Certificate",
        "https://law.cityofsanmateo.org/us/ca/cities/san-mateo/code/27.16.040",
      ],
      [
        "Walnut Creek",
        "Contra Costa",
        "Apply for Walnut Creek’s Home Occupation Permit for a qualifying home business",
        "https://www.walnutcreekca.gov/government/community-development-department/permits/home-occupations",
      ],
      [
        "Walnut Creek",
        "Contra Costa",
        "Check Walnut Creek’s city zoning approval for a cottage food business",
        "https://www.walnutcreekca.gov/government/community-development-department/permits/home-occupations/food-based-home-occupations",
      ],
      [
        "Livermore",
        "Alameda",
        "Apply for Livermore’s Home Occupation Permit for a covered home business",
        "https://www.livermoreca.gov/departments/community-development/planning-faqs",
      ],
      [
        "Milpitas",
        "Santa Clara",
        "Use Milpitas’s home-business application and Planning review",
        "https://www.milpitas.gov/243/Apply",
      ],
      [
        "Salinas",
        "Monterey",
        "Get Salinas’s Home Occupation Permit approval before applying for the license",
        "https://www.salinas.gov/Business/Business-Licenses-and-Home-Based-Business-Permits",
      ],
      [
        "Richmond",
        "Contra Costa",
        "Obtain Richmond’s Certificate of Home Occupation Authorization",
        "https://www.ci.richmond.ca.us/186/Forms-and-Resources",
      ],
      [
        "Antioch",
        "Contra Costa",
        "Complete Antioch’s Home Occupation Use Permit affidavits",
        "https://www.antiochca.gov/DocumentCenter/View/340/Home-Based-Business-License-Application-PDF",
      ],
    ] as const;
    const walnutCommercial = "Apply for Walnut Creek’s Home Occupation Permit for a qualifying home business";
    const walnutFood = "Check Walnut Creek’s city zoning approval for a cottage food business";
    const alamedaCommercial = "Obtain Alameda zoning clearance for your business location";
    describe("California city home-business pathways", () => {
      it.each(rows)(
        "shows %s home instructions for a covered home-business profile (%s, %s)",
        (city, county, title, source) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            homeBased: true,
            activities: title === walnutFood ? ["cottage-food"] : [],
          };
          const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
          const item = items(p).find((x) => x.title === title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            frequency: "once",
            obligationType: "home_occupation",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(item?.ruleId).toBe("local.seeded-city");
          expect(JSON.stringify(item)).toContain(source);
          expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
            true,
          );
          expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
          expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
      it("uses Alameda's residential pathway instead of the general zoning prompt for home businesses", () => {
        const p: BusinessProfile = {
          state: "CA",
          city: "Alameda",
          county: "Alameda",
          entityType: "llc",
          homeBased: true,
        };
        expect(evaluate(p, { asOf: date }).items.some((i) => i.title === alamedaCommercial)).toBe(false);
        expect(
          evaluate({ ...p, homeBased: false }, { asOf: date }).items.some(
            (i) => i.title === alamedaCommercial,
          ),
        ).toBe(true);
      });
      it("shows Walnut Creek's employee/customer condition without asserting it applies to every cottage food operator", () => {
        const p: BusinessProfile = {
          state: "CA",
          city: "Walnut Creek",
          county: "Contra Costa",
          entityType: "llc",
          homeBased: true,
        };
        const ordinary = evaluate(p, { asOf: date }).items;
        const food = evaluate({ ...p, activities: ["cottage-food"] }, { asOf: date }).items;
        expect(ordinary.find((i) => i.title === walnutCommercial)?.description).toContain(
          "work remotely as an employee",
        );
        expect(ordinary.some((i) => i.title === walnutFood)).toBe(false);
        expect(food.some((i) => i.title === walnutCommercial)).toBe(false);
        expect(food.find((i) => i.title === walnutFood)?.description).toMatch(
          /when no employees or customers.*Conditional Use Permit.*when they do/,
        );
      });
    });
  } // california-home-occupation-194.test.ts
  {
    const date = "2026-12-13";
    const rows = [
      [
        "Burbank",
        "Los Angeles",
        "Use Burbank’s Home Occupation Permit and Business Tax Account",
        "https://www.burbankca.gov/web/community-development/business-license-tax",
        "Business Tax Account",
      ],
      [
        "Chula Vista",
        "San Diego",
        "Submit Chula Vista’s Home Occupation Permit with the new license application",
        "https://www.chulavistaca.gov/415/Apply-for-a-Business-License",
        "with the city business license application",
      ],
      [
        "Costa Mesa",
        "Orange",
        "Complete Costa Mesa’s Home Occupation Permit application",
        "https://www.costamesaca.gov/home/showpublisheddocument/7097/638888766118370000",
        "as well as its business license",
      ],
      [
        "Daly City",
        "San Mateo",
        "Submit the Daly City home permit and business license together",
        "https://www.dalycity.org/1166/Home-Occupation-Permit",
        "concurrent review",
      ],
      [
        "Escondido",
        "San Diego",
        "Check Escondido’s minor or major home occupation classification",
        "https://ecode360.com/43266909",
        "minor and major",
      ],
      [
        "Fairfield",
        "Solano",
        "File Fairfield’s Home Occupation Permit as a Fairfield resident business",
        "https://www.fairfield.ca.gov/government/city-departments/community-development/economic-development/business-licensing",
        "fee does not apply",
      ],
      [
        "Fremont",
        "Alameda",
        "Apply in Fremont’s planning portal for a Home Occupation Permit",
        "https://www.fremont.gov/business/home-based-business-150",
        "Citizen Access",
      ],
      [
        "Fullerton",
        "Orange",
        "Acknowledge Fullerton’s home occupation rules on the registration application",
        "https://www.cityoffullerton.com/government/departments/administrative-services-finance/business-registration/home-occupation",
        "code 49",
      ],
      [
        "Irvine",
        "Orange",
        "Complete Irvine’s residential Home Occupation Permit section",
        "https://cityofirvine.gov/formdirectory/community-development/home-occupation-application",
        "residential Home Occupation Permit section",
      ],
      [
        "West Covina",
        "Los Angeles",
        "Complete West Covina’s Home Occupation Form for a residential business",
        "https://westcovina.hdlgov.com/Home/Home/",
        "200 square feet",
      ],
    ] as const;
    describe("California city home-business pathways", () => {
      it.each(rows)(
        "shows %s home instructions for a covered home-business profile (%s, %s)",
        (city, county, title, source, detail) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            homeBased: true,
          };
          const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
          const item = items(p).find((x) => x.title === title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            frequency: "once",
            obligationType: "home_occupation",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(item?.ruleId).toBe("local.seeded-city");
          expect(JSON.stringify(item)).toContain(source);
          expect(item?.description).toContain(detail);
          expect(
            items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
          ).toHaveLength(1);
          expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
            true,
          );
          expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
          expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-195.test.ts
  {
    const date = "2026-12-13";
    const rows = [
      [
        "Stockton",
        "San Joaquin",
        "Get Stockton’s home permit number before applying for a business license",
        "https://ecode360.com/43717378",
        "approved permit number",
      ],
      [
        "Manteca",
        "San Joaquin",
        "Complete Manteca’s zoning review and home occupation application",
        "https://ecode360.com/44092856",
        "administrative zoning conformance",
      ],
      [
        "Tracy",
        "San Joaquin",
        "Check Tracy’s Home Occupation Permit before running a business from home",
        "https://www.cityoftracy.org/Departments/Finance/Business-License-Tax",
        "business license tax certificate",
      ],
      [
        "Pasadena",
        "Los Angeles",
        "Get Pasadena’s Home Occupation Permit approved before getting the business license",
        "https://www.cityofpasadena.net/city-services/home-occupation-permit/",
        "signed permission",
      ],
      [
        "Sunnyvale",
        "Santa Clara",
        "Confirm Sunnyvale’s Planning review for a home-based business license",
        "https://ecode360.com/42730950",
        "detached habitable spaces",
      ],
      [
        "Hayward",
        "Alameda",
        "Check whether Hayward classifies your home business as an expanded home occupation",
        "https://gocodebook.com/library/us/ca/hayward/chapter-10-planning-zoning-and-subdivisions/article-1-zoning-ordinance",
        "expanded-use review",
      ],
      [
        "Orange",
        "Orange",
        "Check the City of Orange’s limits for a home occupation",
        "https://ecode360.com/44843088",
        "one client at a time",
      ],
      [
        "Garden Grove",
        "Orange",
        "Check Garden Grove’s ordinary home office limits before licensing",
        "https://ggcity.org/finance/business-license-faqs",
        "apparent from outside",
      ],
      [
        "San Rafael",
        "Marin",
        "Check the Planning standards in San Rafael’s home-business license review",
        "https://gocodebook.com/library/us/ca/san-rafael/title-14-zoning/division-iv-regulations-applying-in-all-or-several-districts/chapter-14.16-site-and-use-regulations",
        "part of the application",
      ],
      [
        "Riverside",
        "Riverside",
        "Check Riverside’s home occupation zoning when applying for business tax registration",
        "https://library.municode.com/ca/riverside/codes/code_of_ordinances?nodeId=PTIICOOR_TIT19ZO_ARTVBAZOREUSDEPR_CH19.147DOSPPLZODS_19.147.020PELAUS",
        "incidental uses",
      ],
    ] as const;
    describe("California city home-business pathways", () => {
      it.each(rows)(
        "shows %s home instructions for a covered home-business profile (%s, %s)",
        (city, county, title, source, detail) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            homeBased: true,
          };
          const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
          const item = items(p).find((x) => x.title === title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            frequency: "once",
            obligationType: "home_occupation",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(item?.ruleId).toBe("local.seeded-city");
          expect(JSON.stringify(item)).toContain(source);
          expect(item?.description).toContain(detail);
          expect(
            items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
          ).toHaveLength(1);
          expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
            true,
          );
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((i) => i.title === title)).toBe(
            false,
          );
          expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
          expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-196.test.ts
  {
    const date = "2026-12-13";
    const rows = [
      [
        "Clovis",
        "Fresno",
        "Complete Clovis’s Home Occupation Application before business registration",
        "https://businesslicense.cityofclovis.com/",
        "before submitting the business registration application",
      ],
      [
        "Lodi",
        "San Joaquin",
        "Use Lodi’s home occupation permit application for a business based in a city residence",
        "https://www.lodi.gov/DocumentCenter/View/7301/Home-Occupation-Permit-Application-2024-PDF",
        "approved county application",
      ],
      [
        "Madera",
        "Madera",
        "Get Madera’s home permit approved before applying for the business license",
        "https://www.madera.gov/business-building-development/business-economic-development/business-licenses/",
        "After Planning approves it",
      ],
      [
        "Merced",
        "Merced",
        "Check Merced’s minor home occupation certificate or activity-specific review",
        "https://www.cityofmerced.gov/business-and-development/business-licenses/business-license-applications",
        "certificate and business license",
      ],
      [
        "Porterville",
        "Tulare",
        "Submit Porterville’s address-specific home permit with the business license application",
        "https://cms9files.revize.com/PortervilleCA/Finance/H%20O%20P%20APPLICATION.pdf",
        "same location",
      ],
      [
        "Hanford",
        "Kings",
        "Get Hanford’s Home Occupation Permit approved before applying for the business license",
        "https://www.cityofhanfordca.com/194/Business-License",
        "before applying for the business license",
      ],
      [
        "Los Banos",
        "Merced",
        "Use the Los Banos Home Occupation Business License application",
        "https://losbanos.org/business-licenses/",
        "different instructions",
      ],
      [
        "Atwater",
        "Merced",
        "File Atwater’s Home Occupation Permit materials with Planning",
        "https://www.atwater.org/wp-content/uploads/2025/03/Business-License-Application.pdf",
        "one home occupation permit per resident",
      ],
      [
        "Chowchilla",
        "Madera",
        "Include the Home Occupation Permit in Chowchilla’s in-city home business filing",
        "https://cityofchowchilla.org/285/City-Business-License",
        "may not start",
      ],
      [
        "Tulare",
        "Tulare",
        "Get Tulare’s home permit approved before business license issuance",
        "https://codelibrary.amlegal.com/codes/tulare/latest/tulare_ca/0-0-0-43701",
        "separate business license",
      ],
    ] as const;
    describe("California city home-business pathways", () => {
      it.each(rows)(
        "shows %s home instructions for a covered home-business profile (%s, %s)",
        (city, county, title, source, detail) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            homeBased: true,
          };
          const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
          const item = items(p).find((x) => x.title === title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            frequency: "once",
            obligationType: "home_occupation",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(item?.ruleId).toBe("local.seeded-city");
          expect(JSON.stringify(item)).toContain(source);
          expect(item?.description).toContain(detail);
          expect(
            items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
          ).toHaveLength(1);
          expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
            true,
          );
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((i) => i.title === title)).toBe(
            false,
          );
          expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
          expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-197.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Visalia",
        "Tulare",
        "Get Visalia’s home occupation permit as well as the business tax certificate",
        "https://www.visalia.gov/650/Licenses-Permits",
        "separate Business Tax Certificate",
      ],
      [
        "Selma",
        "Fresno",
        "Check Selma’s minor or major home occupation path",
        "https://codelibrary.amlegal.com/codes/selmaca/latest/selma_ca/0-0-0-27738",
        "minor operations follow different standards",
      ],
      [
        "Sanger",
        "Fresno",
        "Check Sanger’s home occupation form before filing for the business license",
        "https://www.ci.sanger.ca.us/399/Fees",
        "may be required",
      ],
      [
        "Reedley",
        "Fresno",
        "Submit Reedley’s home occupation application through Zone Clearance",
        "https://codelibrary.amlegal.com/codes/reedleyca/latest/reedley_ca/0-0-0-14261",
        "maintain the business license separately",
      ],
      [
        "Dinuba",
        "Tulare",
        "Apply for Dinuba’s home business license and permit through Finance",
        "https://ecode360.com/50899756",
        "directs residents to Finance",
      ],
      [
        "Exeter",
        "Tulare",
        "Submit Exeter’s home occupation permit application with the business license",
        "https://cityofexeter.ca.gov/license/",
        "with the business license application",
      ],
      [
        "Kerman",
        "Fresno",
        "Get Kerman’s home occupation approval before the business license is issued",
        "https://ecode360.com/50205682",
        "five days after approval",
      ],
      [
        "Corcoran",
        "Kings",
        "Check Corcoran’s home occupation standards and conditional use route",
        "https://codelibrary.amlegal.com/codes/corcoranca/latest/corcoran_ca/0-0-0-9330",
        "does not require a special use permit",
      ],
      [
        "Fowler",
        "Fresno",
        "Apply for Fowler’s home occupation permit before business license issuance",
        "https://www.fowlercity.org/media/4166",
        "before a business license can be issued",
      ],
      [
        "Orange Cove",
        "Fresno",
        "Confirm Orange Cove’s Planning clearance or home occupation permit",
        "https://cityoforangecove.com/finance-faq/",
        "zoning clearance or a home occupation use permit",
      ],
    ] as const;
    describe("California city home-business pathways", () => {
      it.each(rows)(
        "shows %s home instructions for a covered home-business profile (%s, %s)",
        (city, county, title, source, detail) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            homeBased: true,
          };
          const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
          const item = items(p).find((x) => x.title === title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            frequency: "once",
            obligationType: "home_occupation",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(item?.ruleId).toBe("local.seeded-city");
          expect(JSON.stringify(item)).toContain(source);
          expect(item?.description).toContain(detail);
          expect(
            items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
          ).toHaveLength(1);
          expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
            true,
          );
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((i) => i.title === title)).toBe(
            false,
          );
          expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
          expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
    });
  } // california-home-occupation-198.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "El Centro",
        "Imperial",
        "Attach El Centro’s Planning supplement to the home-business license application",
        "https://www.cityofelcentro.org/DocumentCenter/View/319/Business-License-Application-Packet-PDF",
        "For an El Centro home business, sign the Planning Department",
      ],
      [
        "Brawley",
        "Imperial",
        "Apply to Brawley Planning for the home occupation permit",
        "https://www.brawley-ca.gov/assets/planning/zoning_and_ordinances/brawley-zoning-ordinance.pdf#page=114",
        "For a covered business at a Brawley residence, file the home",
      ],
      [
        "Calexico",
        "Imperial",
        "Obtain Calexico’s Planning permit before operating a home business",
        "https://www.calexico.ca.gov/vertical/sites/%7B342ED706-1EBB-4FDE-BD1E-9543BAD44C09%7D/uploads/Home_Occupancy_Application.pdf",
        "Submit Calexico’s Home Occupation application for a covered ",
      ],
      [
        "Imperial",
        "Imperial",
        "Check Imperial’s home occupancy fee on the initial business license",
        "https://www.imperial.ca.gov/283/Business-License",
        "For a covered business operated from a City of Imperial resi",
      ],
      [
        "Firebaugh",
        "Fresno",
        "Use Firebaugh’s Finance filing for a home business",
        "https://ecode360.com/35140968",
        "For a covered business based in a Firebaugh residence, apply",
      ],
      [
        "Coalinga",
        "Fresno",
        "File Coalinga’s home occupation permit and business license applications",
        "https://www.coalinga.com/312/Licenses-Permits-Taxes",
        "For a covered operation at a Coalinga residence, get the cit",
      ],
      [
        "Avenal",
        "Kings",
        "Check Avenal’s home occupation permit before starting",
        "https://www.cityofavenal.gov/DocumentCenter/View/3940/PDF-Exhibit-A---Zoning-Ordinance#page=278",
        "For a home business in Avenal, review the city’s home occupa",
      ],
      [
        "Dos Palos",
        "Merced",
        "Apply for the Dos Palos home occupation permit with your business license",
        "https://www.dospalos.gov/departments/community/business-licensing",
        "If the residence where you operate is inside Dos Palos, use ",
      ],
      [
        "Pacifica",
        "San Mateo",
        "Apply for Pacifica’s home occupation permit with your business license",
        "https://www.cityofpacifica.org/departments/community-development/business-information-page",
        "For a covered business in a Pacifica residence, request the ",
      ],
    ] as const;
    describe("California city home-business pathways", () => {
      it.each(rows)(
        "shows %s home instructions for a covered home-business profile (%s, %s)",
        (city, county, title, source, detail) => {
          const p: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            homeBased: true,
          };
          const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
          const item = items(p).find((x) => x.title === title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            frequency: "once",
            obligationType: "home_occupation",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
          });
          expect(item?.ruleId).toBe("local.seeded-city");
          expect(JSON.stringify(item)).toContain(source);
          expect(item?.description).toContain(detail);
          expect(
            items(p).filter((i) => i.jurisdiction === "city" && i.obligationType === "home_occupation"),
          ).toHaveLength(1);
          expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
            true,
          );
          expect(items({ ...p, activities: ["family-child-care-home"] }).some((i) => i.title === title)).toBe(
            false,
          );
          expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
          expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
          expect(
            buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title),
          ).toBe(false);
        },
      );
    });
    describe("Alhambra explicit home kitchen", () => {
      const p: BusinessProfile = {
        state: "CA",
        county: "Los Angeles",
        city: "Alhambra",
        entityType: "llc",
        homeBased: true,
      };
      const oldTitle = "Apply for Alhambra's home occupation permit";
      const newTitle = "Use the county health permit path for an Alhambra microenterprise home kitchen";
      const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
      it.each(["mehko", "home-kitchen"] as const)(
        "keeps county health guidance and excludes the city operating permit for %s",
        (activity) => {
          const profile: BusinessProfile = { ...p, activities: [activity] };
          const list = items(profile);
          expect(list.some((i) => i.title === oldTitle)).toBe(false);
          const guidance = list.find((i) => i.title === newTitle);
          expect(guidance).toBeDefined();
          expect(list.find((i) => i.ruleId === "local.home-occupation")?.preemptedBy).toBe(guidance?.id);
          expect(guidance?.description).toContain("Los Angeles County public health permit");
          expect(JSON.stringify(guidance)).toContain("publichealth.lacounty.gov");
          expect(list.some((i) => i.ruleId === "industry.california-home-food")).toBe(true);
          expect(
            buildCalendar(profile, { from: date, to: "2028-01-01" }).events.some(
              (e) => e.title === oldTitle || e.title === newTitle,
            ),
          ).toBe(false);
          expect(items({ ...profile, inUnincorporatedArea: true }).some((i) => i.title === newTitle)).toBe(
            false,
          );
        },
      );
      it("does not infer the exemption for ordinary, unspecified-food, or cottage food profiles", () => {
        for (const profile of [
          p,
          { ...p, foodService: true },
          { ...p, activities: ["cottage-food"] as NonNullable<BusinessProfile["activities"]> },
        ]) {
          expect(items(profile).some((i) => i.title === oldTitle)).toBe(true);
          expect(items(profile).some((i) => i.title === newTitle)).toBe(false);
        }
      });
    });
  }
}
