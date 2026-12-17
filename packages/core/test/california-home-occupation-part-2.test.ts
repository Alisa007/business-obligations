import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Los Gatos",
        "Santa Clara",
        "Include the Los Gatos home occupation form in your business license filing",
        "https://www.losgatosca.gov/924/Applications-Information",
        "For a covered business based at a Los Gatos residenc",
      ],
      [
        "Woodside",
        "San Mateo",
        "Get Woodside’s home occupation permit and renew it with the business license",
        "https://woodsideca.gov/393/Permits",
        "Apply to Woodside Planning for a covered home occupa",
      ],
      [
        "Gustine",
        "Merced",
        "Obtain Gustine’s home occupation permit as well as the business license",
        "https://www.cityofgustine.com/files/documents/HowToDiagram-LicenseTypes1741111216081926AM.pdf",
        "If you run a covered business from a Gustine residen",
      ],
      [
        "San Juan Bautista",
        "San Benito",
        "Use San Juan Bautista’s Planning application for a home occupation",
        "https://cms6.revize.com/revize/sanjuanbautistaca/document_center/Departments/Planning/210625%20Home%20Occupation.pdf",
        "For a covered business at a city residence, use the ",
      ],
      [
        "Hollister",
        "San Benito",
        "Obtain Hollister’s Planning permit for a business based at home",
        "https://files.hollister.ca.gov/government/departments/development_services/planning/starting_a_business.php",
        "If a covered business is based at a residence inside",
      ],
      [
        "Gonzales",
        "Monterey",
        "Apply to Gonzales Planning for a home occupation permit",
        "https://gonzalesca.gov/services/finance/business-license",
        "A covered business based at a residence within Gonza",
      ],
      [
        "Livingston",
        "Merced",
        "Use Livingston’s home occupation permit application",
        "https://www.cityoflivingston.org/media/10021",
        "For a covered business operated from a Livingston re",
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
    describe("Los Angeles County business licensing and address routing", () => {
      const profile: BusinessProfile = { state: "CA", county: "Los Angeles", entityType: "llc" };
      const title = "Check Los Angeles County’s list of licensed business activities";
      const items = (subject: BusinessProfile) => evaluate(subject, { asOf: date }).items;
      it.each(["Malibu", "Santa Clarita", "Westlake Village"])(
        "screens %s by address and activity",
        (city) => {
          const subject = { ...profile, city };
          const item = items(subject).find((entry) => entry.ruleId === "local.business-license");
          expect(item).toMatchObject({ title, kind: "prompt", jurisdiction: "county" });
          expect(item?.description).toContain("not every business");
          expect(JSON.stringify(item)).toContain("ttc.lacounty.gov");
          const food: BusinessProfile = { ...subject, activities: ["restaurant"] };
          expect(items(food).some((entry) => entry.title.includes("food establishment health permit"))).toBe(
            true,
          );
          expect(items(food).some((entry) => entry.title === title)).toBe(true);
          expect(
            buildCalendar(food, { from: date, to: "2028-01-01" }).events.some(
              (event) => event.title === title,
            ),
          ).toBe(false);
        },
      );
      it("does not invent a universal license for incorporated Calabasas", () => {
        const subject: BusinessProfile = {
          ...profile,
          city: "Calabasas",
          inUnincorporatedArea: false,
          activities: ["restaurant"],
        };
        expect(items(subject).some((entry) => entry.ruleId === "local.business-license")).toBe(false);
        expect(items(subject).some((entry) => entry.title.includes("food establishment health permit"))).toBe(
          true,
        );
        expect(items({ ...subject, inUnincorporatedArea: true }).some((entry) => entry.title === title)).toBe(
          true,
        );
      });
      it("does not infer unincorporated jurisdiction solely from the Canyon Country name", () => {
        expect(items({ ...profile, city: "Canyon Country" }).some((entry) => entry.title === title)).toBe(
          false,
        );
        expect(
          items({ ...profile, city: "Canyon Country", inUnincorporatedArea: true }).some(
            (entry) => entry.title === title,
          ),
        ).toBe(true);
        expect(
          items({ ...profile, city: "Santa Clarita", inUnincorporatedArea: false }).some(
            (entry) => entry.title === title,
          ),
        ).toBe(true);
      });
      it("does not substitute LA County guidance in another county", () => {
        expect(
          items({ ...profile, city: "Westlake Village", county: "Ventura", inUnincorporatedArea: true }).some(
            (entry) => entry.title === title,
          ),
        ).toBe(false);
      });
    });
  } // california-home-occupation-200.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Greenfield",
        "Monterey",
        "Get Greenfield Planning clearance for a covered home business",
        "https://ecode360.com/47084606",
      ],
      [
        "King City",
        "Monterey",
        "Get King City’s home occupation permit before applying for the business license",
        "https://kingcity.com/m/faq?cat=21",
      ],
      [
        "Sand City",
        "Monterey",
        "Apply to Sand City Planning for a home occupation permit",
        "https://sandcity.org/city-forms/",
      ],
      [
        "Seaside",
        "Monterey",
        "Obtain Seaside’s home occupation permit and business license",
        "https://www.seasideca.gov/DocumentCenter/View/1997",
      ],
      [
        "Marina",
        "Monterey",
        "Use Marina’s Planning Services application for a home occupation",
        "https://cityofmarina.org/685/Business-Guide",
      ],
      [
        "Pacific Grove",
        "Monterey",
        "Get Pacific Grove zoning clearance for a local home business",
        "https://pacificgrove.hdlgov.com/Home/Home/",
      ],
      [
        "Capitola",
        "Santa Cruz",
        "Apply for Capitola’s home occupation permit in addition to the business license",
        "https://www.cityofcapitola.gov/878/Start-a-Business",
      ],
      [
        "Watsonville",
        "Santa Cruz",
        "Check whether Watsonville requires a home occupation permit",
        "https://ecode360.com/51606402",
      ],
      [
        "Scotts Valley",
        "Santa Cruz",
        "Complete the Scotts Valley home occupation review",
        "https://www.scottsvalley.gov/DocumentCenter/View/113/Home-Occupation-Form-PDF",
      ],
      [
        "Santa Cruz",
        "Santa Cruz",
        "Get Santa Cruz zoning clearance for a covered home business",
        "https://www.santacruzca.gov/Government/City-Departments/Community-Development/Forms-and-Resources",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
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
        if (city === "Watsonville") {
          expect(own[0]?.description).toContain("annual income under $500");
        }
      });
    });
  } // california-home-occupation-201.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Blue Lake",
        "Humboldt",
        "File Blue Lake’s home occupation application with the City Clerk",
        "https://bluelake.ca.gov/city-services/business-licensing/",
      ],
      [
        "Cloverdale",
        "Sonoma",
        "Obtain Cloverdale’s home occupation permit and keep the business license current",
        "https://ecode360.com/48028989",
      ],
      [
        "Eureka",
        "Humboldt",
        "Check which Eureka planning approval your home business needs",
        "https://codelibrary.amlegal.com/codes/eureka/latest/eureka_ca/0-0-0-59343",
      ],
      [
        "Ferndale",
        "Humboldt",
        "Use Ferndale’s home occupation permit application",
        "https://ci.ferndale.ca.us/wp/permits/home-occupancy-permit.pdf",
      ],
      [
        "Mount Shasta",
        "Siskiyou",
        "Select the Mount Shasta home occupation permit for your activity",
        "https://www.mtshastaca.gov/media/2161",
      ],
      [
        "Weed",
        "Siskiyou",
        "Apply for Weed’s home occupation permit separately from the business license",
        "https://weed.hdlgov.com/Home/Home",
      ],
      [
        "Willits",
        "Mendocino",
        "Use the Willits home occupation permit form for a home location",
        "https://www.cityofwillits.org/DocumentCenter/View/1758/Home-Occupation-Permit_fillablepdf",
      ],
      [
        "Lakeport",
        "Lake",
        "Apply for Lakeport’s zoning permit for a covered home business",
        "https://cms7files.revize.com/lakeportca/Home%20Occupation%20Fillable.pdf",
      ],
      [
        "Mendota",
        "Fresno",
        "Obtain Mendota home occupation approval before the business license",
        "https://cityofmendota.com/wp-content/uploads/2024/04/4-3-24-Special-Planning-Commission-Meeting-Agenda-Packet.pdf#page=186",
      ],
      [
        "Crescent City",
        "Del Norte",
        "Check Crescent City’s planning route for a home occupation",
        "https://www.crescentcity.org/media/Community-Development/General%20Development%20Permit%20Application.pdf",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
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
        if (city === "Eureka") {
          expect(own[0]?.description).toContain("Minor Use Permit");
        }
        if (city === "Crescent City") {
          expect(own[0]?.description).toContain("which approval applies");
        }
      });
    });
  } // california-home-occupation-202.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Brisbane",
        "San Mateo",
        "Use Brisbane’s home business occupation permit checklist",
        "https://www.brisbaneca.gov/DocumentCenter/View/969/Home-Occupation-Permit-PDF",
      ],
      [
        "Clearlake",
        "Lake",
        "Get Clearlake’s home occupation permit for a covered business",
        "https://www.clearlake.ca.us/DocumentCenter/View/2511/Zoning-Ordinance--Updated-Jan-2025#page=104",
      ],
      [
        "Half Moon Bay",
        "San Mateo",
        "Submit Half Moon Bay’s home occupation information before license issuance",
        "https://ecode360.com/47033410",
      ],
      [
        "Millbrae",
        "San Mateo",
        "Apply for Millbrae’s home occupation permit as well as the business license",
        "https://www.ci.millbrae.ca.us/402/Starting-a-Business-in-the-City-of-Millb",
      ],
      [
        "San Carlos",
        "San Mateo",
        "Use San Carlos’s residential zoning review form",
        "https://sancarlos.hdlgov.com/Apply/Apply1/BusinessLicense",
      ],
      [
        "Belmont",
        "San Mateo",
        "Submit Belmont’s home occupation affidavit with the license application",
        "https://belmont.hdlgov.com/Home/Home/BusinessLicense",
      ],
      [
        "Ukiah",
        "Mendocino",
        "Obtain Ukiah zoning clearance for a covered home business",
        "https://cityofukiah.com/wp-content/uploads/2024/03/Home-Occupations_2024.pdf",
      ],
      [
        "Sonoma",
        "Sonoma",
        "Use the City of Sonoma home occupation permit application",
        "https://storage.googleapis.com/proudcity/sonomaca/uploads/2017/12/HomeOccupationPermit-2.27.2023.pdf",
      ],
      [
        "Colma",
        "San Mateo",
        "Check which Colma approval applies to the proposed home business",
        "https://storage.googleapis.com/proudcity/colmaca/2017/04/497cfa0c-5.03-zoning-code_2024_2026-updates.pdf#page=145",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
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
    it("separates the conditional Humboldt County home approval from its license and city rules", () => {
      const title = "Check Humboldt County’s home occupation approval before applying";
      const p: BusinessProfile = {
        state: "CA",
        county: "Humboldt",
        city: "McKinleyville",
        inUnincorporatedArea: true,
        homeBased: true,
        entityType: "llc",
      };
      const withCounty = evaluate(p, { asOf: date }).items;
      const own = withCounty.find((x) => x.title === title);
      expect(own).toMatchObject({ kind: "prompt", jurisdiction: "county", frequency: "once" });
      expect(own?.description).toContain("may be required");
      expect(withCounty.some((x) => x.title.includes("Humboldt County business license"))).toBe(true);
      for (const profile of [
        { state: "CA", county: "Humboldt", city: "Eureka", homeBased: true, entityType: "llc" } as const,
        { ...p, city: "Eureka", inUnincorporatedArea: false },
        { ...p, homeBased: false },
      ]) {
        expect(evaluate(profile, { asOf: date }).items.some((x) => x.title === title)).toBe(false);
      }
      expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
        false,
      );
    });
  } // california-home-occupation-203.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Rio Dell",
        "Humboldt",
        "Use Rio Dell’s home occupation supplemental form",
        "https://www.cityofriodell.ca.gov/270/Business-Licenses",
      ],
      [
        "Galt",
        "Sacramento",
        "Get Galt’s home occupation permit before starting",
        "https://ecode360.com/47804904",
      ],
      [
        "Elk Grove",
        "Sacramento",
        "Check Elk Grove’s home occupation standards",
        "https://ecode360.com/50246525",
      ],
      [
        "Calistoga",
        "Napa",
        "Submit Calistoga’s home occupation agreement to Planning",
        "https://www.calistogaca.gov/Services/Copy-of-Businesses-1/Copy-of-Business-License-FAQs-1",
      ],
      [
        "St. Helena",
        "Napa",
        "Include St. Helena’s home occupation form with the business license",
        "https://www.cityofsthelena.gov/161/Business-Licenses",
      ],
      [
        "Yountville",
        "Napa",
        "Check which Yountville home occupation approval applies",
        "https://ecode360.com/42571043",
      ],
      [
        "Napa",
        "Napa",
        "Include Napa’s home occupation form in the business license application",
        "https://www.cityofnapa.org/DocumentCenter/View/10214/ED-Small-Business-Startup-Guide#page=8",
      ],
      [
        "Dixon",
        "Solano",
        "Apply for Dixon’s home occupation permit for a home business",
        "https://www.cityofdixonca.gov/ApplyforaBusinessLicense",
      ],
      [
        "Suisun City",
        "Solano",
        "Get Development Services approval for a Suisun City home occupation",
        "https://www.suisun.com/Departments/Finance-Department/Business-Licenses",
      ],
      [
        "Rio Vista",
        "Solano",
        "Use Rio Vista’s home occupation use permit application",
        "https://www.riovistacity.com/media/9061",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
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
        if (city === "Elk Grove") {
          expect(own[0]?.description).toContain("does not need a special city planning permit");
          expect(items(p).some((x) => x.obligationType === "business_license")).toBe(true);
        }
        if (city === "Dixon") {
          expect(own[0]?.description).toContain("not a waiver");
        }
      });
    });
  } // california-home-occupation-204.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Pittsburg",
        "Contra Costa",
        "Use Pittsburg’s Planning application for a home occupation",
        "https://www.pittsburgca.gov/home/showpublisheddocument/7703/637479142624630000",
      ],
      [
        "Brentwood",
        "Contra Costa",
        "Check Brentwood’s home occupation use permit requirements",
        "https://ecode360.com/43627281",
      ],
      [
        "Oakley",
        "Contra Costa",
        "Attach Oakley’s home occupation application when required",
        "https://www.oakleyca.gov/163/Business-License-Information",
      ],
      [
        "Danville",
        "Contra Costa",
        "Apply to Danville Planning for a home occupation permit",
        "https://www.danville.ca.gov/DocumentCenter/View/4916/Home-Business-Requirements-PDF",
      ],
      [
        "Martinez",
        "Contra Costa",
        "Use Martinez’s home occupation application for a home business",
        "https://martinez.hdlgov.com/Home/Home",
      ],
      [
        "Orinda",
        "Contra Costa",
        "Submit Orinda’s home occupation form to Planning",
        "https://www.cityoforinda.gov/DocumentCenter/View/1918/Home-Occupation-Application",
      ],
      [
        "Pinole",
        "Contra Costa",
        "Apply for Pinole’s home occupation permit and keep the business license current",
        "https://codelibrary.amlegal.com/codes/pinole/latest/pinole_ca/0-0-0-11088",
      ],
      [
        "Pleasant Hill",
        "Contra Costa",
        "Check whether your Pleasant Hill home business needs a permit",
        "https://ecode360.com/49383715",
      ],
      [
        "San Pablo",
        "Contra Costa",
        "Complete San Pablo’s home occupation permit form",
        "https://www.sanpabloca.gov/907/Business-License",
      ],
      [
        "Lafayette",
        "Contra Costa",
        "Check Lafayette’s home occupation rules for your residence",
        "https://www.lovelafayette.org/business/business-licenses",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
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
        if (city === "Lafayette") {
          expect(own[0]?.description).toContain("does not issue a general business license");
          expect(items(p).some((x) => x.ruleId === "local.business-license")).toBe(false);
        }
        if (city === "Pleasant Hill") {
          expect(own[0]?.description).toContain("Permit triggers include");
        }
      });
    });
  } // california-home-occupation-205.test.ts
  {
    const date = "2026-12-14";
    const rows = [
      [
        "Foster City",
        "San Mateo",
        "Review Foster City’s home occupation standards with your license application",
        "https://www.fostercity.org/m/faq#question-207-answer",
      ],
      [
        "South San Francisco",
        "San Mateo",
        "Complete South San Francisco’s home occupation zoning form",
        "https://www.ssf.net/files/assets/public/v/1/finance/documents/business-license-form.pdf#page=3",
      ],
      [
        "Menlo Park",
        "San Mateo",
        "Get Menlo Park’s home occupation permit before operating",
        "https://www.menlopark.gov/Government/Departments/Administrative-Services/Finance/Business-license",
      ],
      [
        "San Bruno",
        "San Mateo",
        "Apply for San Bruno’s home occupation permit before operating",
        "https://ecode360.com/45184000",
      ],
      [
        "American Canyon",
        "Napa",
        "Check American Canyon’s initial home occupation permit requirement",
        "https://law.cityofamericancanyon.org/us/ca/cities/american-canyon/code/19.29.040",
      ],
      [
        "Los Altos",
        "Santa Clara",
        "Submit Los Altos’s home occupation form with the business license",
        "https://www.losaltosca.gov/246/Zoning-Approval-Home-Occupation",
      ],
      [
        "Campbell",
        "Santa Clara",
        "Get Campbell’s home occupation permit in addition to the business license",
        "https://www.campbellca.gov/287/Business-Basics-Guide",
      ],
      [
        "Redwood City",
        "San Mateo",
        "Check Redwood City’s rules for a home occupation allowed by right",
        "https://library.municode.com/ca/redwood_city/codes/zoning_code?nodeId=ART31SPUS_31.18STJUSAMAINVEMA",
      ],
      [
        "Cupertino",
        "Santa Clara",
        "Check Cupertino’s standards for a conforming home occupation",
        "https://www.cupertino.gov/Your-City/Departments/Community-Development/Code-Enforcement/Resources/FAQs",
      ],
      [
        "Saratoga",
        "Santa Clara",
        "Complete Saratoga’s home occupation acknowledgement for the license",
        "https://www.saratoga.ca.us/DocumentCenter/View/5799/Business-License-Application-Complete-2025#page=2",
      ],
    ] as const;
    describe("California home-business approvals", () => {
      it.each(rows)("routes a covered home business in %s", (city, county, title, source) => {
        const p: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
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
        if (city === "American Canyon") {
          expect(own[0]?.description).toContain("previously issued Napa County");
          expect(items(p).some((x) => x.obligationType === "business_license")).toBe(true);
        }
        if (city === "Redwood City") {
          expect(own[0]?.description).toContain("by right");
        }
      });
    });
  }
}
