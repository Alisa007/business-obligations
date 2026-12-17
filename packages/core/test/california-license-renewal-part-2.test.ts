import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const asOf = "2026-12-12";
    const profile = (city: string, county: string): BusinessProfile => ({
      state: "CA",
      city,
      county,
      entityType: "llc",
      inUnincorporatedArea: false,
      naics: "541611",
    });
    const fixed = [
      [
        "San Ramon",
        "Contra Costa",
        "Obtain a San Ramon business license or tax certificate",
        "Renew a San Ramon business license",
        "filing",
      ],
      [
        "Redwood City",
        "San Mateo",
        "Obtain a Redwood City business license or tax certificate",
        "Renew a Redwood City business license tax certificate",
        "payment",
      ],
      [
        "Tustin",
        "Orange",
        "Obtain a Tustin business license or tax certificate",
        "Renew a Tustin business license for the next calendar year",
        "filing",
      ],
      [
        "Dublin",
        "Alameda",
        "Apply for an initial City of Dublin business license",
        "Renew a Dublin business registration by its expiration",
        "payment",
      ],
      [
        "Gilroy",
        "Santa Clara",
        "Obtain a Gilroy business license or tax certificate",
        "Renew a Gilroy business license on its tax-year schedule",
        "payment",
      ],
      [
        "Encinitas",
        "San Diego",
        "Obtain a Encinitas business license or tax certificate",
        "Renew an Encinitas business registration before it expires",
        "filing",
      ],
      [
        "La Mesa",
        "San Diego",
        "Obtain a La Mesa business license or tax certificate",
        "Renew a La Mesa business license at the end of its term",
        "payment",
      ],
      [
        "Cupertino",
        "Santa Clara",
        "Obtain a Cupertino business license or tax certificate",
        "Renew a Cupertino business license by its expiration",
        "filing",
      ],
      [
        "Santee",
        "San Diego",
        "Obtain a Santee business license or tax certificate",
        "Renew a Santee business license by its listed expiration",
        "filing",
      ],
      [
        "Cypress",
        "Orange",
        "Obtain a Cypress business license or tax certificate",
        "Renew a Cypress business license for the next fiscal year",
        "filing",
      ],
      [
        "Morgan Hill",
        "Santa Clara",
        "Obtain a Morgan Hill business license or tax certificate",
        "Renew a Morgan Hill business license for the July-through-June year",
        "filing",
      ],
      [
        "Danville",
        "Contra Costa",
        "Obtain a Danville business license or tax certificate",
        "Renew a Danville business license and recheck any fee exemption",
        "filing",
      ],
      [
        "Barstow",
        "San Bernardino",
        "Obtain and renew a Barstow business license",
        "Check the Barstow business license renewal date for your term",
        "payment",
      ],
      [
        "San Fernando",
        "Los Angeles",
        "Obtain and renew a San Fernando business license",
        "Renew a San Fernando business license on its assigned tax schedule",
        "payment",
      ],
      [
        "American Canyon",
        "Napa",
        "Obtain a American Canyon business license or tax certificate",
        "Renew an American Canyon business license and pay the annual fee",
        "payment",
      ],
      [
        "Angels Camp",
        "Calaveras",
        "Obtain a Angels Camp business license or tax certificate",
        "Renew an Angels Camp business license before it expires",
        "payment",
      ],
      [
        "Bradbury",
        "Los Angeles",
        "Obtain a Bradbury business license or tax certificate",
        "Pay the Bradbury annual business license tax before expiration",
        "payment",
      ],
      [
        "Capitola",
        "Santa Cruz",
        "Obtain a Capitola business license or tax certificate",
        "Pay the Capitola business license renewal tax by January 15",
        "payment",
      ],
      [
        "Chowchilla",
        "Madera",
        "Obtain a Chowchilla business license or tax certificate",
        "Pay the annual Chowchilla business license fee",
        "payment",
      ],
      [
        "Del Mar",
        "San Diego",
        "Obtain a Del Mar business license or tax certificate",
        "Renew a Del Mar business license by December 31",
        "payment",
      ],
      [
        "Exeter",
        "Tulare",
        "Obtain a Exeter business license or tax certificate",
        "Renew an Exeter business license at the start of the calendar year",
        "payment",
      ],
      [
        "Foster City",
        "San Mateo",
        "Obtain a Foster City business license or tax certificate",
        "Renew a Foster City business license and check the current tax category",
        "payment",
      ],
      [
        "Gustine",
        "Merced",
        "Obtain a Gustine business license or tax certificate",
        "Renew a Gustine business license for the next fiscal year",
        "payment",
      ],
      [
        "Hughson",
        "Stanislaus",
        "Obtain a Hughson business license or tax certificate",
        "Present the existing Hughson business license when renewing",
        "filing",
      ],
      [
        "Jackson",
        "Amador",
        "Obtain a Jackson business license or tax certificate",
        "Renew a Jackson business license on its tax schedule",
        "payment",
      ],
      [
        "McFarland",
        "Kern",
        "Obtain a McFarland business license or tax certificate",
        "Renew an existing McFarland business license through the city portal",
        "filing",
      ],
      [
        "Monte Sereno",
        "Santa Clara",
        "Obtain a Monte Sereno business license or tax certificate",
        "Pay the Monte Sereno business license renewal on July 1",
        "payment",
      ],
      [
        "Newman",
        "Stanislaus",
        "Obtain a Newman business license or tax certificate",
        "Pay the annual Newman business license renewal",
        "payment",
      ],
      [
        "Oakdale",
        "Stanislaus",
        "Obtain a Oakdale business license or tax certificate",
        "Pay the annual Oakdale business license tax",
        "payment",
      ],
      [
        "Pacific Grove",
        "Monterey",
        "Obtain a Pacific Grove business license or tax certificate",
        "File the Pacific Grove business license renewal by July 1",
        "filing",
      ],
      [
        "Rancho Palos Verdes",
        "Los Angeles",
        "Obtain a Rancho Palos Verdes business license or tax certificate",
        "Submit the Rancho Palos Verdes business license renewal application",
        "filing",
      ],
      [
        "St. Helena",
        "Napa",
        "Obtain a St. Helena business license or tax certificate",
        "Renew a St. Helena business license by January 31",
        "filing",
      ],
      [
        "Shafter",
        "Kern",
        "Obtain a Shafter business license or tax certificate",
        "Use the annual renewal option for a Shafter business license",
        "filing",
      ],
      [
        "Signal Hill",
        "Los Angeles",
        "Obtain a Signal Hill business license or tax certificate",
        "Pay the Signal Hill business license tax for your renewal period",
        "payment",
      ],
      [
        "Sonora",
        "Tuolumne",
        "Obtain a Sonora business license or tax certificate",
        "Renew a Sonora business license and pay the annual tax",
        "payment",
      ],
      [
        "Stanton",
        "Orange",
        "Obtain a Stanton business license or tax certificate",
        "Renew a Stanton business tax certificate for the next calendar year",
        "payment",
      ],
      [
        "Sutter Creek",
        "Amador",
        "Obtain a Sutter Creek business license or tax certificate",
        "Renew a Sutter Creek business license for its applicable term",
        "filing",
      ],
      [
        "Taft",
        "Kern",
        "Obtain a Taft business license or tax certificate",
        "File the sworn prior-year statement with the Taft business tax renewal",
        "filing",
      ],
      [
        "West Hollywood",
        "Los Angeles",
        "Obtain a West Hollywood business license or tax certificate",
        "Renew the West Hollywood business tax certificate each year",
        "filing",
      ],
      [
        "Woodside",
        "San Mateo",
        "Obtain a Woodside business license or tax certificate",
        "Renew a Woodside business license on its anniversary",
        "filing",
      ],
    ] as const;
    const added = [
      [
        "El Centro",
        "Imperial",
        "Check the El Centro business license rules",
        "Pay the El Centro business license tax on your assigned renewal cycle",
        "payment",
      ],
      [
        "Porterville",
        "Tulare",
        "Review applicable local licenses and permits in Porterville",
        "Pay the Porterville business license tax on the schedule for your class",
        "payment",
      ],
      [
        "Villa Park",
        "Orange",
        "Check the Villa Park business license rules",
        "Renew the Villa Park business license and report receipts when required",
        "payment",
      ],
      [
        "Waterford",
        "Stanislaus",
        "Check the Waterford business license rules",
        "Pay the annual Waterford business license tax in advance",
        "payment",
      ],
      [
        "Riverbank",
        "Stanislaus",
        "Obtain a Riverbank business license or tax certificate",
        "Renew the Riverbank business license and pay the applicable fee",
        "payment",
      ],
      [
        "Poway",
        "San Diego",
        "Check the Poway business license rules",
        "Renew the Poway business certificate through city online services",
        "filing",
      ],
      [
        "Hollister",
        "San Benito",
        "Review applicable local licenses and permits in Hollister",
        "Renew the Hollister business license for the applicable term",
        "payment",
      ],
      [
        "Imperial",
        "Imperial",
        "Obtain an Imperial city business license",
        "Renew the Imperial business license for the period on your record",
        "payment",
      ],
    ] as const;
    describe("California city license renewal scheduling", () => {
      it.each([...fixed, ...added])(
        "places the %s renewal after its setup license",
        (city, county, initial, renewal, category) => {
          const business = profile(city, county);
          const plan = planLaunch(business, { startDate: asOf });
          const setup = plan.steps.find((s) => s.item.title === initial);
          const upkeep = plan.steps.find((s) => s.item.title === renewal);
          expect(setup?.phase).toBe("license");
          expect(upkeep?.phase).toBe("operate");
          expect(upkeep?.dependsOn).toContain(setup!.item.id);
          expect(upkeep?.item).toMatchObject({
            category,
            jurisdiction: "city",
            kind: "prompt",
            frequency: "ongoing",
          });
          expect(upkeep?.item.due).toBeUndefined();
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === renewal,
            ),
          ).toBe(false);
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (e) => e.title === renewal,
            ),
          ).toBe(false);
        },
      );
      it.each(["Nevada", "Placer"])("does not prescribe a general Truckee license in %s County", (county) => {
        const items = evaluate(profile("Truckee", county), { asOf }).items.filter(
          (i) => i.ruleId === "local.seeded-city",
        );
        expect(items.some((i) => i.title === "Obtain a Truckee business license")).toBe(false);
        const guidance = items.find(
          (i) => i.title === "Check whether Truckee requires a specialty business license",
        );
        expect(guidance).toMatchObject({
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(guidance?.description).toContain("does not issue a general town business license");
        expect(guidance?.description).toContain("taxi services and gun sales");
      });
    });
  } // california-license-renewal-audit-128.test.ts
  {
    const asOf = "2026-12-12";
    const profile = (city: string, county: string): BusinessProfile => ({
      state: "CA",
      city,
      county,
      entityType: "llc",
      inUnincorporatedArea: false,
      naics: "541611",
    });
    const renewals = [
      [
        "Hanford",
        "Kings",
        "Check the Hanford business license rules",
        "Renew the Hanford business license in the city portal",
        "My Invoices",
      ],
      [
        "Huron",
        "Fresno",
        "Obtain a Huron business license",
        "Use the Huron renewal form for your fee classification",
        "flat-fee and gross-sales",
      ],
      [
        "San Joaquin",
        "Fresno",
        "Obtain a City of San Joaquin business license",
        "Renew the City of San Joaquin license for the term on your certificate",
        "ordinary three-month terms",
      ],
      [
        "Lancaster",
        "Los Angeles",
        "Hold a Lancaster business license",
        "Renew an existing Lancaster business license before it expires",
        "12-month term",
      ],
      [
        "Kerman",
        "Fresno",
        "Obtain a Kerman business license",
        "Pay the Kerman business license fee for your next term",
        "annual license term starts January 1",
      ],
      [
        "Pleasanton",
        "Alameda",
        "Apply for a new Pleasanton business license before opening",
        "Renew the Pleasanton business license and report the required figures",
        "expire December 31",
      ],
      [
        "Yuba City",
        "Sutter",
        "Check the Yuba City business license rules",
        "Renew the Yuba City business license on its anniversary schedule",
        "day after the license expires",
      ],
    ] as const;
    const corrections = [
      [
        "Pinole",
        "Contra Costa",
        "Obtain a Pinole business license or tax certificate",
        "payable in advance January 1",
      ],
      [
        "City Of Industry",
        "Los Angeles",
        "Obtain a City of Industry business license or use permit",
        "Contractors and subcontractors based outside the city",
      ],
    ] as const;
    describe("California city licensing corrections", () => {
      it.each(renewals)(
        "places the %s renewal after first-time licensing",
        (city, county, initial, title, detail) => {
          const business = profile(city, county);
          const plan = planLaunch(business, { startDate: asOf });
          const first = plan.steps.find((s) => s.item.title === initial);
          const renewal = plan.steps.find((s) => s.item.title === title);
          expect(first?.phase).toBe("license");
          expect(renewal?.phase).toBe("operate");
          expect(renewal?.dependsOn).toContain(first!.item.id);
          expect(renewal?.item).toMatchObject({
            kind: "prompt",
            frequency: "ongoing",
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(renewal?.item.description).toContain(detail);
          expect(renewal?.item.due).toBeUndefined();
          expect(
            buildCalendar(business, { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
          expect(
            evaluate({ ...business, inUnincorporatedArea: true }, { asOf }).items.some(
              (i) => i.title === title,
            ),
          ).toBe(false);
        },
      );
      it.each(corrections)("corrects existing requirements in %s", (city, county, title, detail) => {
        const items = evaluate(profile(city, county), { asOf }).items.filter(
          (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
        );
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({
          title,
          jurisdiction: "city",
          provenance: {
            checkedOn: expect.toSatisfy((on: string) => on >= (city === "Pinole" ? "2026-12-16" : asOf)),
          },
        });
        expect(items[0]!.description).toContain(detail);
        if (city === "Pinole") {
          expect(items[0]!.description).not.toContain("renewal is due December 31");
          expect(items[0]!.description).toContain("January 31");
          expect(items[0]!.description).toContain("Certificate of Compliance");
          expect(items[0]!.due).toBeUndefined();
          expect(
            buildCalendar(profile(city, county), { from: "2027-01-01", to: "2027-12-31" }).events.some(
              (event) => event.title === title,
            ),
          ).toBe(false);
        }
        if (city === "City Of Industry") {
          expect(items[0]!.description).toContain("does not charge business-license or renewal fees");
          expect(items[0]!.cost).toMatchObject({ basis: "free", amount: 0 });
        }
      });
    });
  } // california-license-renewal-audit-129.test.ts
  {
    const asOf = "2026-12-12";
    const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
      city,
      county,
      inUnincorporatedArea,
      state: "CA",
      entityType: "llc",
      naics: "541611",
    });
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.title === title);
    const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
    describe("California local license, tax-registration and renewal corrections", () => {
      it.each([
        [
          "Clovis",
          "Fresno",
          "Apply for a Clovis business tax certificate",
          "Renew Clovis business tax certificate",
          "March 15",
        ],
        [
          "Fort Jones",
          "Siskiyou",
          "Apply for a Fort Jones business license determination",
          "Renew a Fort Jones annual business license",
          "day licenses",
        ],
        [
          "Palmdale",
          "Los Angeles",
          "Obtain a Palmdale business license",
          "Pay Palmdale’s business license renewal tax",
          "not four quarterly payments",
        ],
        [
          "Merced",
          "Merced",
          "Apply for the Merced business license",
          "Renew a City of Merced business license in Civic Access",
          "dashboard",
        ],
      ])("separates %s startup and existing-account renewal", (city, county, initial, title, detail) => {
        const p = profile(city, county);
        const plan = planLaunch(p, { startDate: asOf });
        const setup = plan.steps.find((s) => s.item.title === initial);
        const step = plan.steps.find((s) => s.item.title === title);
        expect(setup?.phase).toBe("license");
        expect(step?.phase).toBe("operate");
        expect(step?.dependsOn).toContain(setup!.item.id);
        expect(step?.item.description).toContain(detail);
        if (city === "Clovis") {
          expect(step?.item.description).toContain("$5,000 or less");
          expect(step?.item.description).toContain("March 1");
        }
        expect(step?.item.due).toBeUndefined();
        expect(events(p).some((e) => e.title === title || e.title === initial)).toBe(false);
      });

      it("uses the sheriff for county-only activities without replacing the city of Orange license", () => {
        const city = profile("Orange", "Orange");
        const county = profile("North Tustin", "Orange", true);
        const title = "Check Orange County’s activity-specific licenses";
        const license = find(county, title);
        expect(license).toMatchObject({ jurisdiction: "county", kind: "prompt", frequency: "once" });
        expect(license?.url[0]).toContain("ocsheriff.gov");
        expect(find(city, title)).toBeUndefined();
        expect(
          evaluate(city, { asOf }).items.some(
            (i) => i.obligationType === "business_license" && i.jurisdiction === "city",
          ),
        ).toBe(true);
      });

      it("does not schedule January 1 for a new unincorporated Alameda County business", () => {
        const p = profile("Castro Valley", "Alameda", true);
        const title = "Obtain the Alameda County business license";
        const license = find(p, title);
        expect(license?.description).toContain("plus a second-year declaration and tax, by March 1");
        expect(license?.description).toContain("ordinary renewal is January 1");
        expect(events(p).some((e) => e.title === title)).toBe(false);
      });

      it("shows Sacramento County's three-year general license outside city limits only", () => {
        const title = "Check Sacramento County’s general business license";
        const license = find(profile("Arden Arcade", "Sacramento", true), title);
        expect(license?.description).toContain("three years");
        expect(find(profile("Sacramento", "Sacramento"), title)).toBeUndefined();
      });

      it("shows the county's additional tobacco credential only for relevant profiles", () => {
        const title = "Obtain a Sacramento County tobacco retailer license";
        const p = profile("Arden Arcade", "Sacramento", true);
        const activity = find({ ...p, activities: ["vape-retail"] }, title);
        expect(activity?.description).toContain("each retail location");
        expect(find({ ...p, naics: "459991" }, title)).toBeDefined();
        expect(find(p, title)).toBeUndefined();
        expect(find({ ...profile("Sacramento", "Sacramento"), naics: "459991" }, title)).toBeUndefined();
      });

      it("keeps county lodging registration separate from monthly returns", () => {
        const p = { ...profile("Arden Arcade", "Sacramento", true), activities: ["lodging"] };
        const title = "Register for Sacramento County lodging tax before opening";
        const first = find(p, title);
        expect(first).toMatchObject({ category: "registration", frequency: "once" });
        expect(first?.url[1]).toContain("tot-registration-form.pdf");
        expect(events(p).some((e) => e.title === title)).toBe(false);
        expect(
          events(p).some((e) => e.title === "File the Sacramento County transient occupancy tax return"),
        ).toBe(true);
        expect(find({ ...p, city: "Sacramento", inUnincorporatedArea: false }, title)).toBeUndefined();
      });

      it("shows Woodland's special permit and window only for sidewalk vending", () => {
        const title = "Obtain the Woodland sidewalk vending permit";
        const p = profile("Woodland", "Yolo");
        const seller = { ...p, activities: ["sidewalk-vendor"] };
        const permit = find(seller, title);
        expect(permit).toMatchObject({ category: "permit", jurisdiction: "city" });
        expect(permit?.description).toContain("90 to 30 days before expiration");
        expect(find(p, title)).toBeUndefined();
        expect(find({ ...seller, inUnincorporatedArea: true }, title)).toBeUndefined();
      });
    });
  }
}
