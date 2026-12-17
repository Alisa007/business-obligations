import {
  buildCalendar,
  evaluate,
  localize,
  localizePlan,
  planLaunch,
  toICS,
  type BusinessProfile,
} from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

{
  {
    const asOf = "2026-12-16";
    const cases = [
      [
        "Columbia",
        "Hudson",
        "Columbia County Department of Health",
        "county",
        [
          "https://www.columbiacountyny.gov/DocumentCenter/View/2795/Application-Packet---Full-Service-Food-9-29-26",
        ],
      ],
      [
        "Delaware",
        "Delhi",
        "New York State Department of Health, Oneonta District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Essex",
        "Elizabethtown",
        "New York State Department of Health, Saranac Lake District Office",
        "state",
        ["https://health.essexcountyny.gov/about-us/"],
      ],
      [
        "Franklin",
        "Malone",
        "New York State Department of Health, Saranac Lake District Office",
        "state",
        ["https://health.essexcountyny.gov/about-us/"],
      ],
      [
        "Fulton",
        "Gloversville",
        "New York State Department of Health, Herkimer District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Greene",
        "Catskill",
        "New York State Department of Health, Oneonta District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Hamilton",
        "Lake Pleasant",
        "New York State Department of Health, Saranac Lake District Office",
        "state",
        ["https://health.essexcountyny.gov/about-us/"],
      ],
      [
        "Herkimer",
        "Herkimer",
        "New York State Department of Health, Herkimer District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Jefferson",
        "Watertown",
        "New York State Department of Health, Watertown District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Lewis",
        "Lowville",
        "New York State Department of Health, Watertown District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Montgomery",
        "Amsterdam",
        "New York State Department of Health, Herkimer District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Otsego",
        "Oneonta",
        "New York State Department of Health, Oneonta District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Schuyler",
        "Watkins Glen",
        "New York State Department of Health, Hornell District Office",
        "state",
        ["https://www.steubencountyny.gov/296/Environmental-Services"],
      ],
      [
        "St. Lawrence",
        "Canton",
        "New York State Department of Health, Canton District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Steuben",
        "Hornell",
        "New York State Department of Health, Hornell District Office",
        "state",
        ["https://www.steubencountyny.gov/296/Environmental-Services"],
      ],
      [
        "Sullivan",
        "Monticello",
        "New York State Department of Health, Middletown District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/press/releases/2023/2023-03-13_new_office_location.htm"],
      ],
      [
        "Warren",
        "Glens Falls",
        "New York State Department of Health, Glens Falls District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Washington",
        "Hudson Falls",
        "New York State Department of Health, Glens Falls District Office",
        "state",
        ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
      ],
      [
        "Wyoming",
        "Warsaw",
        "Wyoming County Health Department, Environmental Health",
        "county",
        ["https://www.wyomingcountyny.gov/239/Food-Service"],
      ],
    ] as const;
    function profile(county: string, city: string): BusinessProfile {
      return { state: "NY", county, city, entityType: "llc", naics: "722511", activities: ["food-service"] };
    }
    const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";
    it.each(cases)(
      "links %s County restaurants to the responsible food permit office",
      (county, city, authority, jurisdiction, urls) => {
        const startup = profile(`${county} County`, city);
        const formed = { ...startup, isFormed: true };
        const result = evaluate(formed, { asOf });
        const items = result.items.filter(permit);
        expect(items).toHaveLength(1);
        const item = items[0]!;
        expect(item).toMatchObject({ authority, jurisdiction });
        if (jurisdiction === "state") {
          expect(item.jurisdictionId).toBe("US-NY");
        }
        expect(item.url).toEqual(urls);
        const plan = planLaunch(startup, { startDate: asOf });
        expect(plan.steps.find((s) => s.item.id === item.id)?.item.url).toEqual(item.url);
        const translation = localize(result, es).items.find((i) => i.id === item.id);
        expect(translation?.title).not.toBe(item.title);
        expect(translation?.url).toEqual(item.url);
        expect(localizePlan(plan, es).steps.find((s) => s.item.id === item.id)?.item.title).toEqual(
          translation?.title,
        );
        expect(
          buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((i) => i.itemId === item.id),
        ).toBe(false);
        expect(evaluate({ ...formed, activities: [], naics: "541611" }, { asOf }).items.some(permit)).toBe(
          false,
        );
      },
    );
    it("leaves unmapped and already-correct county offices, NYC and other states unchanged", () => {
      const schoharie = evaluate(profile("Schoharie", "Schoharie"), { asOf }).items.find(permit);
      expect(schoharie?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
      const saratoga = evaluate(profile("Saratoga", "Saratoga Springs"), { asOf }).items.find(permit);
      expect(saratoga?.authority).toBe("Saratoga County Department of Health");
      expect(saratoga?.jurisdiction).toBe("county");
      const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
      expect(nyc.items).toContainEqual(
        expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
      );
      const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
      expect(pa?.url?.[0]).toContain("eriecountypa.gov");
    });
  } // food-license-route-305.test.ts
  {
    const asOf = "2026-12-16";
    const cases = [
      [
        "MI",
        "Oakland",
        "Troy",
        "Oakland County Health Division",
        "county",
        "https://www.oaklandcountymi.gov/community/health/public-health-services/environmental-health/food-safety",
      ],
      [
        "MI",
        "Wayne",
        "Dearborn",
        "Wayne County Environmental Health Section",
        "county",
        "https://www.waynecountymi.gov/Government/Departments/Health-Human-Veterans-Services/Public-Health/Environmental-Health/Food-Safety/Food-Service-Licensing",
      ],
      [
        "MI",
        "Wayne",
        "Detroit",
        "Detroit Health Department",
        "city",
        "https://detroitmi.gov/departments/detroit-health-department/programs-and-services/food-safety/opening-or-purchasing-new-restaurant",
      ],
      [
        "MI",
        "Macomb",
        "Sterling Heights",
        "Macomb County Health Department",
        "county",
        "https://www.macombgov.org/departments/health-department/environmental-health-services/food-safety-program/food-0",
      ],
      [
        "MI",
        "Kent",
        "Grand Rapids",
        "Kent County Health Department",
        "county",
        "https://www.kentcountymi.gov/618/Food-Safety-Services",
      ],
      [
        "MI",
        "Kalamazoo",
        "Kalamazoo",
        "Kalamazoo County Health and Community Services",
        "county",
        "https://www.kalcounty.gov/280/Plan-Review",
      ],
      [
        "NY",
        "Broome",
        "Binghamton",
        "Broome County Health Department",
        "county",
        "https://broomecountyny.gov/eh/food/",
      ],
      [
        "NY",
        "Seneca",
        "Waterloo",
        "Seneca County Health Department",
        "county",
        "https://senecacountyhealthny.gov/forms/DOH_3915_Appl_for_Permit_to_Operate-ADA.pdf",
      ],
      [
        "CA",
        "Alameda",
        "Alameda",
        "Alameda County Environmental Health Department",
        "county",
        "https://health.alamedacountyca.gov/unit/food-safety/",
      ],
    ] as const;
    const profile = (state: BusinessProfile["state"], county: string, city: string): BusinessProfile => ({
      state,
      county,
      city,
      entityType: "llc",
      naics: "722511",
    });
    const genericPermit = (i: { title: string }) =>
      i.title === "Obtain food service establishment / health permit";
    const berkeleyPermit = (i: { title: string }) =>
      i.title === "Use Berkeley’s city permit for a fixed food facility";
    it.each(cases)(
      "uses the official %s %s food permit route for %s",
      (state, county, city, authority, jurisdiction, url) => {
        const p = profile(state, county, city);
        const formed = { ...p, isFormed: true };
        const result = evaluate(formed, { asOf });
        const items = result.items.filter(genericPermit);
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({ authority, jurisdiction });
        expect(items[0]?.url?.[0]).toBe(url);
        const i = items[0]!;
        const start = planLaunch(p, { startDate: asOf });
        expect(start.steps.find((s) => s.item.id === i.id)?.item.url?.[0]).toBe(url);
        expect(localize(result, es).items.find((x) => x.id === i.id)?.url?.[0]).toBe(url);
        expect(localizePlan(start, es).steps.find((s) => s.item.id === i.id)?.item.url?.[0]).toBe(url);
        expect(
          buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === i.id),
        ).toBe(false);
        expect(evaluate({ ...p, naics: "541611" }, { asOf }).items.some(genericPermit)).toBe(false);
      },
    );
    it("uses just Berkeley’s city food permit for fixed restaurants and does not make it an event permit", () => {
      const p = profile("CA", "Alameda County", "City of Berkeley");
      const result = evaluate({ ...p, isFormed: true }, { asOf });
      expect(result.items.some(genericPermit)).toBe(false);
      const matches = result.items.filter(berkeleyPermit);
      expect(matches).toHaveLength(1);
      const i = matches[0]!;
      expect(i).toMatchObject({
        authority: "Berkeley Environmental Health Division",
        jurisdiction: "city",
        frequency: "ongoing",
      });
      expect(i.url?.[0]).toContain("berkeleyca.gov");
      const start = planLaunch(p, { startDate: asOf });
      expect(start.steps.some((s) => s.item.id === i.id)).toBe(true);
      expect(localize(result, es).items.find((x) => x.id === i.id)?.title).not.toBe(i.title);
      expect(
        buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
          (e) => e.itemId === i.id,
        ),
      ).toBe(false);
      for (const q of [
        { ...p, inUnincorporatedArea: true },
        { ...p, county: "Contra Costa" },
        { ...p, naics: "722330" },
      ]) {
        const items = evaluate(q, { asOf }).items;
        expect(items.some(genericPermit)).toBe(true);
        expect(items.some(berkeleyPermit)).toBe(false);
      }
    });
    it("does not route a non-city Wayne profile or a mismatched county to Detroit", () => {
      const p = profile("MI", "Wayne", "Detroit");
      expect(
        evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.find(genericPermit)?.authority,
      ).toBe("Wayne County Environmental Health Section");
      expect(evaluate({ ...p, county: "Oakland" }, { asOf }).items.find(genericPermit)?.authority).toBe(
        "Oakland County Health Division",
      );
    });
  } // food-license-route-306.test.ts
  {
    const asOf = "2026-12-16";
    const profile = (county: string, city: string): BusinessProfile => ({
      state: "MI",
      county,
      city,
      entityType: "llc",
      naics: "722511",
    });
    const rows = [
      [
        "Barry",
        "Hastings",
        "Barry-Eaton District Health Department",
        "https://barryeatonhealth.org/restaurants-and-other-food-establishments/",
      ],
      [
        "Eaton",
        "Charlotte",
        "Barry-Eaton District Health Department",
        "https://barryeatonhealth.org/restaurants-and-other-food-establishments/",
      ],
      [
        "Branch",
        "Coldwater",
        "Branch-Hillsdale-St. Joseph Community Health Agency",
        "https://bhsj.org/food-service/",
      ],
      [
        "St. Joseph County",
        "Sturgis",
        "Branch-Hillsdale-St. Joseph Community Health Agency",
        "https://bhsj.org/food-service/",
      ],
      [
        "Clare",
        "Harrison",
        "Central Michigan District Health Department",
        "https://www.cmdhd.org/planreview",
      ],
      [
        "Isabella",
        "Mount Pleasant",
        "Central Michigan District Health Department",
        "https://www.cmdhd.org/planreview",
      ],
      [
        "Charlevoix",
        "Charlevoix",
        "Health Department of Northwest Michigan",
        "https://nwhealth.org/food-safety/",
      ],
      ["Otsego", "Gaylord", "Health Department of Northwest Michigan", "https://nwhealth.org/food-safety/"],
      [
        "Benzie",
        "Frankfort",
        "Benzie-Leelanau District Health Department",
        "https://www.bldhd.org/food-service/",
      ],
      [
        "Leelanau",
        "Northport",
        "Benzie-Leelanau District Health Department",
        "https://www.bldhd.org/food-service/",
      ],
      [
        "Cass",
        "Dowagiac",
        "Van Buren/Cass District Health Department",
        "https://vbcassdhd.org/environmental-health/food-service-licensing/",
      ],
      [
        "Van Buren",
        "South Haven",
        "Van Buren/Cass District Health Department",
        "https://vbcassdhd.org/environmental-health/food-service-licensing/",
      ],
      [
        "Kalkaska",
        "Kalkaska",
        "District Health Department #10",
        "https://www.dhd10.org/environmental-health/food-service/establishment-licenses/",
      ],
      [
        "Manistee",
        "Manistee",
        "District Health Department #10",
        "https://www.dhd10.org/environmental-health/food-service/establishment-licenses/",
      ],
      [
        "Ottawa",
        "Holland",
        "Ottawa County Department of Public Health",
        "https://miottawa.org/health/environmental/food-services/food-service-licenses/",
      ],
      [
        "Jackson",
        "Jackson",
        "Jackson County Health Department",
        "https://mijackson.org/1150/Plan-ReviewLicensing-for-Restaurants",
      ],
    ] as const;
    const generic = "Obtain food service establishment / health permit";
    const localLicense = (i: { title: string }) =>
      i.title === generic ||
      /^Obtain (?:and renew )?.*food (?:service |establishment )?licen[cs]e/i.test(i.title);
    it.each(rows)(
      "uses the one applicable local restaurant licence for %s, %s",
      (county, city, authority, url) => {
        for (const extra of [{}, { activities: ["food-service"] as const }] as const) {
          const p: BusinessProfile = {
            ...profile(county, city),
            ...(extra.activities ? { activities: [...extra.activities] } : {}),
          };
          const result = evaluate({ ...p, isFormed: true }, { asOf });
          const items = result.items.filter(localLicense);
          expect(items.map((x) => x.title)).toHaveLength(1);
          const item = items[0]!;
          expect(item).toMatchObject({ authority, jurisdiction: "county" });
          expect(item.url?.[0]).toBe(url);
          expect(localize(result, es).items.find((i) => i.id === item.id)?.url?.[0]).toBe(url);
          const start = planLaunch(p, { startDate: asOf });
          expect(
            start.steps.filter((step) => localLicense(step.item)).map((step) => step.item.url?.[0]),
          ).toEqual([url]);
          expect(localizePlan(start, es).steps.some((step) => step.item.url?.[0] === url)).toBe(true);
          const { events } = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2027-05-04" });
          const foodEvents = events.filter((event) => event.itemId === item.id);
          if (county === "Jackson") {
            expect(foodEvents.map((event) => event.date)).toEqual(["2027-04-30"]);
            expect(toICS(foodEvents)).toContain("DTSTART;VALUE=DATE:20270430");
          } else {
            expect(foodEvents).toEqual([]);
          }
        }
      },
    );
    it("retains the Ottawa risk-based fee and removes unrelated state charges from fixed restaurant paths", () => {
      const food = (county: string, city: string) =>
        evaluate(
          { ...profile(county, city), isFormed: true, activities: ["food-service"] },
          { asOf },
        ).items.find(localLicense);
      expect(food("Ottawa", "Holland")?.cost).toMatchObject({ min: 724, max: 1001, currency: "USD" });
      expect(food("Eaton", "Charlotte")?.cost).toMatchObject({ min: 795, max: 1328 });
      expect(food("Isabella", "Mount Pleasant")?.cost).toMatchObject({ min: 410, max: 725 });
      expect(food("Jackson", "Jackson")?.cost).toEqual({ basis: "varies", currency: "USD" });
    });
    it("does not rewrite a retail, mobile, home, caterer or temporary pathway", () => {
      const p = profile("Ottawa", "Holland");
      for (const q of [
        { ...p, naics: "445110" },
        { ...p, naics: "722330" },
        { ...p, naics: "722320" },
        { ...p, activities: ["food-service", "community-event-food"] },
        { ...p, activities: ["food-service", "temporary-food-vendor"] },
        { ...p, activities: ["food-service", "food-truck"] },
        { ...p, activities: ["food-service", "cottage-food"], homeBased: true },
        { ...p, naics: "541611" },
        { ...p, state: "KS", county: "Ottawa", city: "Minneapolis" },
      ] as BusinessProfile[]) {
        expect(evaluate(q, { asOf }).items.some((i) => i.url?.includes(rows[14][3]))).toBe(false);
      }
    });
  }
}
