import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

{
  {
    const adlm = "ADLM Counties Environmental Public Health";
    const lee = "Lee County Health Department";
    const cg = "Cerro Gordo County Department of Public Health";
    const ial = "Iowa Department of Inspections, Appeals, and Licensing";
    const urlAdlm = "https://adlmenv.com/food/";
    const urlLee = "https://www.leecountyiowa.gov/pview.aspx?catid=0&id=21109";
    const urlCg =
      "https://cghealth.com/wp-content/uploads/2021/11/Food-Establishment-License-Application-Fillable-2019-1.pdf";
    const urlIal = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments";
    const mapping = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";
    const cases = [
      ["Appanoose", "Centerville", adlm, urlAdlm],
      ["Davis", "Bloomfield", adlm, urlAdlm],
      ["Lucas", "Chariton", adlm, urlAdlm],
      ["Monroe", "Albia", adlm, urlAdlm],
      ["Lee", "Fort Madison", lee, urlLee],
      ["Des Moines", "Burlington", lee, urlLee],
      ["Henry", "Mount Pleasant", lee, urlLee],
      ["Van Buren", "Keosauqua", lee, urlLee],
      ["Cerro Gordo", "Mason City", cg, urlCg],
      ["Butler", "Allison", ial, urlIal],
    ];
    it.each(cases)(
      "routes %s County to the issuer of its food-establishment license",
      (county, city, authority, application) => {
        const profile: BusinessProfile = {
          state: "IA",
          county,
          city,
          entityType: "llc",
          naics: "722511",
          inUnincorporatedArea: true,
          activities: ["food-service"],
        };
        const asOf = "2026-12-16";
        const result = evaluate({ ...profile, isFormed: true }, { asOf });
        const item = result.items.find(
          (item) =>
            item.jurisdiction === "county" &&
            item.title.startsWith("Obtain and renew ") &&
            item.title.endsWith("food establishment license"),
        );
        const id = item?.id;
        expect(item?.authority).toBe(authority);
        expect(item?.url).toEqual([application, mapping]);
        const plan = planLaunch(profile, { startDate: asOf });
        expect(plan.steps.find((step) => step.item.id === id)?.item.url).toEqual(item?.url);
        const localized = localize(result, es).items.find((item) => item.id === id);
        expect(localized?.title).toMatch(/^Obtener y renovar/);
        expect(localized?.url).toEqual(item?.url);
        expect(localizePlan(plan, es).steps.find((step) => step.item.id === id)?.item.title).toBe(
          localized?.title,
        );
        const ordinary = evaluate({ ...profile, isFormed: true, activities: [], naics: "541611" }, { asOf });
        expect(ordinary.items.some((item) => item.id === id)).toBe(false);
        const calendar = buildCalendar({ ...profile, isFormed: true }, { from: asOf, to: "2028-01-01" });
        expect(calendar.events.some((event) => event.itemId === id)).toBe(false);
      },
    );
  } // food-license-route-289.test.ts
  {
    const application =
      "https://www.siouxlanddistricthealth.org/home/showpublisheddocument/1467/638918127575830000";
    const jurisdictions =
      "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";
    const state = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments";
    const cases = [
      ["Cherokee", "Cherokee"],
      ["Clay", "Spencer"],
      ["Dickinson", "Spirit Lake"],
      ["Emmet", "Estherville"],
      ["Lyon", "Rock Rapids"],
      ["O'Brien", "Primghar"],
      ["Osceola", "Sibley"],
      ["Palo Alto", "Emmetsburg"],
      ["Plymouth", "Le Mars"],
      ["Sioux", "Orange City"],
    ];
    it.each(cases)(
      "routes %s County food-service establishments to Siouxland District Health",
      (county, city) => {
        const asOf = "2026-12-16";
        const profile: BusinessProfile = {
          state: "IA",
          city,
          county,
          inUnincorporatedArea: true,
          entityType: "llc",
          naics: "722511",
          activities: ["food-service"],
        };
        const formed = { ...profile, isFormed: true };
        const result = evaluate(formed, { asOf });
        const item = result.items.find(
          (i) =>
            i.jurisdiction === "county" &&
            i.title.startsWith("Obtain and renew ") &&
            i.title.endsWith("food establishment license"),
        );
        expect(item?.authority).toBe("Siouxland District Health Department");
        expect(item?.url).toEqual([application, jurisdictions, state]);
        const plan = planLaunch(profile, { startDate: asOf });
        expect(plan.steps.find((s) => s.item.id === item?.id)?.item.url).toEqual(item?.url);
        const translated = localize(result, es).items.find((i) => i.id === item?.id);
        expect(translated?.title).toMatch(/^Obtener y renovar/);
        expect(translated?.description).not.toEqual(item?.description);
        expect(translated?.url).toEqual(item?.url);
        expect(localizePlan(plan, es).steps.find((s) => s.item.id === item?.id)?.item.title).toEqual(
          translated?.title,
        );
        expect(
          evaluate({ ...formed, activities: [], naics: "541611" }, { asOf }).items.some(
            (i) => i.id === item?.id,
          ),
        ).toBe(false);
        expect(
          buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === item?.id),
        ).toBe(false);
        if (county === "Clay") {
          expect(item?.cost).toMatchObject({ basis: "varies", min: 150, max: 400 });
          expect(item?.penalty).toBeUndefined();
        }
      },
    );
  } // food-license-route-299.test.ts
  {
    const asOf = "2026-12-16";
    const cases = [
      [
        "PA",
        "Allegheny",
        "Pittsburgh",
        "Allegheny County Health Department",
        "county",
        "www.alleghenycounty.us",
      ],
      ["PA", "Bucks", "Doylestown", "Bucks County Department of Health", "county", "www.buckscounty.gov"],
      ["PA", "Chester", "West Chester", "Chester County Health Department", "county", "www.chesco.org"],
      ["PA", "Erie", "Erie", "Erie County Department of Health", "county", "eriecountypa.gov"],
      [
        "PA",
        "Montgomery",
        "Norristown",
        "Montgomery County Office of Public Health",
        "county",
        "assets.montgomerycountypa.gov",
      ],
      [
        "PA",
        "Philadelphia",
        "Philadelphia",
        "Philadelphia Department of Licenses and Inspections",
        "city",
        "www.phila.gov",
      ],
      ["PA", "Lehigh", "Bethlehem", "Bethlehem Health Bureau", "city", "www.bethlehem-pa.gov"],
      ["PA", "Northampton", "Bethlehem City", "Bethlehem Health Bureau", "city", "www.bethlehem-pa.gov"],
      ["IA", "Jones", "Anamosa", "Linn County Public Health", "county", "www.linncountyiowa.gov"],
      [
        "IA",
        "Washington",
        "Washington",
        "Washington County Environmental Health",
        "county",
        "washingtoncounty.iowa.gov",
      ],
      [
        "IA",
        "Dubuque",
        "Dubuque",
        "Iowa Department of Inspections, Appeals, and Licensing",
        "state",
        "www.cityofdubuque.org",
      ],
      [
        "IA",
        "Dubuque",
        "Dyersville",
        "Iowa Department of Inspections, Appeals, and Licensing",
        "state",
        "dial.iowa.gov",
      ],
    ] as const;
    function profile(state: string, county: string, city: string): BusinessProfile {
      return {
        state,
        county,
        city,
        inUnincorporatedArea: false,
        entityType: "llc",
        naics: "722511",
        activities: ["food-service"],
      };
    }
    const food = (i: { title: string }) =>
      /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
        i.title,
      );
    it.each(cases)(
      "uses the official food-license path for %s %s / %s",
      (state, county, city, authority, jurisdiction, domain) => {
        const startup = profile(state, county, city);
        const formed = { ...startup, isFormed: true };
        const result = evaluate(formed, { asOf });
        const items = result.items.filter(food);
        expect(items).toHaveLength(1);
        const item = items[0]!;
        expect(item).toMatchObject({ authority, jurisdiction });
        expect(item.url?.[0]).toMatch(`https://${domain}/`);
        const plan = planLaunch(startup, { startDate: asOf });
        expect(plan.steps.find((s) => s.item.id === item.id)?.item.url).toEqual(item.url);
        const translated = localize(result, es).items.find((i) => i.id === item.id);
        expect(translated?.title).not.toBe(item.title);
        expect(translated?.url).toEqual(item.url);
        expect(localizePlan(plan, es).steps.find((s) => s.item.id === item.id)?.item.title).toBe(
          translated?.title,
        );
        expect(
          buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === item.id),
        ).toBe(false);
        expect(evaluate({ ...formed, activities: [], naics: "541611" }, { asOf }).items.some(food)).toBe(
          false,
        );
      },
    );
    it("does not apply incorporated city sources to unincorporated lookalikes, or make Delaware County assumptions", () => {
      const items = (p: BusinessProfile) => evaluate({ ...p, isFormed: true }, { asOf }).items.filter(food);
      expect(
        items({ ...profile("IA", "Dubuque", "Dubuque"), inUnincorporatedArea: true }).flatMap(
          (i) => i.url ?? [],
        ),
      ).not.toContain("https://www.cityofdubuque.org/174/Food-License-Safety-and-Inspection");
      for (const p of [
        profile("PA", "Northampton", "Bethlehem Township"),
        { ...profile("PA", "Lehigh", "Bethlehem"), inUnincorporatedArea: true },
      ]) {
        expect(items(p).some((i) => i.authority === "Bethlehem Health Bureau")).toBe(false);
      }
      expect(items(profile("PA", "Delaware", "Media"))[0]?.url).toEqual([
        "https://www.pa.gov/agencies/dos/programs/business",
      ]);
    });
  } // food-license-route-300.test.ts
  {
    const current = "2026-12-16";
    const cases = [
      ["Aston Township", "Aston Township Board of Health", "city", "astontownship.net"],
      ["Clifton Heights Boro", "Clifton Heights Borough", "city", "ecode360.com"],
      ["Lower Chichester Twp", "Lower Chichester Township", "city", "lowerchitwp.com"],
      ["Marple Township", "Marple Township", "city", "marpletwp.com"],
      ["Ridley Township", "Ridley Township Health Officer", "city", "www.ridleytwp.org"],
      ["Springfield Township", "Springfield Township Board of Health", "city", "www.springfielddelco.org"],
      ["Thornbury Township", "Thornbury Township Board of Health", "city", "ecode360.com"],
      ["Upper Chichester Township", "Upper Chichester Township Health Officer", "city", "www.upperchi.org"],
      ["Eddystone Borough", "Delaware County Health Department", "county", "www.delcopa.gov"],
      ["Middletown Township", "Middletown Township Health Department", "city", "middletowndelcopa.gov"],
    ] as const;
    function profile(city: string): BusinessProfile {
      return {
        state: "PA",
        county: "Delaware County",
        city,
        inUnincorporatedArea: false,
        entityType: "llc",
        naics: "722511",
        activities: ["food-service"],
      };
    }
    const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";
    it.each(cases)(
      "uses the applicable local food permit route in %s",
      (city, authority, jurisdiction, host) => {
        const startup = profile(city);
        const formed = { ...startup, isFormed: true };
        const result = evaluate(formed, { asOf: current });
        const items = result.items.filter(permit);
        expect(items).toHaveLength(1);
        const item = items[0]!;
        expect(item).toMatchObject({ authority, jurisdiction });
        expect(new URL(item.url?.[0] ?? "").hostname).toBe(host);
        const plan = planLaunch(startup, { startDate: current });
        expect(plan.steps.find((s) => s.item.id === item.id)?.item.url).toEqual(item.url);
        const spanish = localize(result, es).items.find((i) => i.id === item.id);
        expect(spanish?.title).not.toBe(item.title);
        expect(spanish?.url).toEqual(item.url);
        expect(localizePlan(plan, es).steps.find((s) => s.item.id === item.id)?.item.title).toEqual(
          spanish?.title,
        );
        expect(
          buildCalendar(formed, { from: current, to: "2028-01-01" }).events.some((i) => i.itemId === item.id),
        ).toBe(false);
        expect(
          evaluate({ ...formed, activities: [], naics: "541611" }, { asOf: current }).items.some(permit),
        ).toBe(false);
      },
    );
    it.each([
      ["Eddystone Borough", "2026-09-30", "2026-10-01", "Eddystone Borough Board of Health"],
      ["Middletown Township", "2026-12-31", "2027-01-01", "Middletown Township Health Department"],
    ])("changes %s issuer on its documented transfer date", (city, before, after, authority) => {
      const p = profile(city);
      expect(evaluate(p, { asOf: before }).items.find(permit)?.authority).toBe(authority);
      expect(evaluate(p, { asOf: after }).items.find(permit)?.authority).toBe(
        "Delaware County Health Department",
      );
      expect(planLaunch(p, { startDate: after }).steps.find((s) => permit(s.item))?.item.authority).toBe(
        "Delaware County Health Department",
      );
    });
    it("does not route unresolved places, lookalikes or nearby boroughs to an unverified office", () => {
      const fallback = [
        profile("Media"),
        profile("Ridley Park Borough"),
        profile("Springfield Borough"),
        {
          ...profile("Springfield Township"),
          inUnincorporatedArea: true,
        },
        {
          ...profile("Thornbury Township"),
          county: "Chester County",
        },
      ];
      for (const p of fallback) {
        expect(evaluate(p, { asOf: current }).items.find(permit)?.authority).toMatch(
          /health department \(Pennsylvania\)$|Chester County Health Department/,
        );
      }
    });
  } // food-license-route-301.test.ts
  {
    const asOf = "2026-12-16";
    const cases = [
      [
        "Albany",
        "Albany",
        "Albany County Department of Health",
        "www.albanycountyny.gov",
        "/environmental-health-forms",
      ],
      [
        "Dutchess",
        "Poughkeepsie",
        "Dutchess County Department of Health",
        "apps.dutchessny.gov",
        "/health-permits",
      ],
      [
        "Erie",
        "Buffalo",
        "Erie County Department of Health",
        "www3.erie.gov",
        "/envhealth/how-open-food-service-establishment",
      ],
      [
        "Monroe",
        "Rochester",
        "Monroe County Department of Public Health",
        "www.monroecounty.gov",
        "/eh-food",
      ],
      [
        "Nassau",
        "Long Beach",
        "Nassau County Department of Health",
        "www.nassaucountyny.gov",
        "/3029/Food-Protection",
      ],
      [
        "Onondaga",
        "Syracuse",
        "Onondaga County Health Department",
        "onondaga.gov",
        "/health-env/food-protection/",
      ],
      [
        "Orange",
        "Goshen",
        "Orange County Department of Health",
        "www.orangecountyny.gov",
        "/539/Applications-Forms-Permits-Documents",
      ],
      [
        "Putnam",
        "Carmel",
        "Putnam County Department of Health",
        "putnamcountyny.gov",
        "/health/environmental",
      ],
      [
        "Suffolk",
        "Riverhead",
        "Suffolk County Department of Health Services",
        "suffolkcountyny.gov",
        "/Departments/Health-Services/Public-Health-Protection/Food-Protection",
      ],
      [
        "Ulster",
        "Kingston",
        "Ulster County Department of Health",
        "www.ulstercountyny.gov",
        "/Departments/Health/Environmental-Health-Division/Food-Safety/Food-Service-Permits",
      ],
    ] as const;
    function profile(county: string, city: string): BusinessProfile {
      return { state: "NY", county, city, entityType: "llc", naics: "722511", activities: ["food-service"] };
    }
    const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";
    it.each(cases)(
      "links %s County restaurants directly to the current food permit process",
      (county, city, authority, host, path) => {
        const startup = profile(`${county} County`, city);
        const formed = { ...startup, isFormed: true };
        const result = evaluate(formed, { asOf });
        const items = result.items.filter(permit);
        expect(items).toHaveLength(1);
        const item = items[0]!;
        expect(item).toMatchObject({ authority, jurisdiction: "county" });
        expect(item.url).toEqual([`https://${host}${path}`]);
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
    it("leaves nearby counties, NYC-specific permits and out-of-state matches unchanged", () => {
      const rockland = evaluate(profile("Rockland", "New City"), { asOf }).items.find(permit);
      expect(rockland?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
      const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
      expect(nyc.items).toContainEqual(
        expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
      );
      const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
      expect(pa?.url?.[0]).toContain("eriecountypa.gov");
    });
  } // food-license-route-302.test.ts
  {
    const asOf = "2026-12-16";
    const cases = [
      [
        "Cayuga",
        "Auburn",
        "Cayuga County Environmental Health Division",
        "www.cayugacounty.gov",
        "/439/Food-Program",
      ],
      [
        "Chautauqua",
        "Jamestown",
        "Chautauqua County Health Department",
        "chautauquacountyny.gov",
        "/environmental-health/permitting",
      ],
      [
        "Chemung",
        "Elmira",
        "Chemung County Environmental Health Services",
        "www.chemungcountyny.gov",
        "/937/New-or-Prospective-Food-Service-Operator",
      ],
      [
        "Clinton",
        "Plattsburgh",
        "Clinton County Health Department",
        "clintoncountyny.gov",
        "/index.php/health/businesses/food-service-establishments",
      ],
      [
        "Niagara",
        "Lockport",
        "Niagara County Department of Health",
        "downloads.niagaracounty.gov",
        "/departments/a-f/environmental_health/food_protection_information/index.php",
      ],
      ["Oneida", "Utica", "Oneida County Health Department", "oneidacountyny.gov", "/business/"],
      [
        "Rensselaer",
        "Troy",
        "Rensselaer County Department of Health",
        "www.renscony.gov",
        "/253/Food-Service-Sanitation",
      ],
      [
        "Saratoga",
        "Saratoga Springs",
        "Saratoga County Department of Health",
        "www.saratogacountyny.gov",
        "/departments/health/environmental/food-service-establishments/",
      ],
      [
        "Schenectady",
        "Schenectady",
        "Schenectady County Environmental Health Division",
        "www.schenectadycountyny.gov",
        "/envi-health/permits",
      ],
      [
        "Tompkins",
        "Ithaca",
        "Tompkins County Whole Health",
        "www.tompkinscountyny.gov",
        "/All-Departments/Whole-Health/EH/Food-Program",
      ],
    ] as const;
    function profile(county: string, city: string): BusinessProfile {
      return { state: "NY", county, city, entityType: "llc", naics: "722511", activities: ["food-service"] };
    }
    const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";
    it.each(cases)(
      "links %s County restaurants directly to its county food permit instructions",
      (county, city, authority, host, path) => {
        const startup = profile(`${county} County`, city);
        const formed = { ...startup, isFormed: true };
        const result = evaluate(formed, { asOf });
        const items = result.items.filter(permit);
        expect(items).toHaveLength(1);
        const item = items[0]!;
        expect(item).toMatchObject({ authority, jurisdiction: "county" });
        expect(item.url).toEqual([`https://${host}${path}`]);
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
    it("leaves nearby counties, NYC-specific permits and out-of-state matches unchanged", () => {
      const schoharie = evaluate(profile("Schoharie", "Schoharie"), { asOf }).items.find(permit);
      expect(schoharie?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
      const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
      expect(nyc.items).toContainEqual(
        expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
      );
      const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
      expect(pa?.url?.[0]).toContain("eriecountypa.gov");
    });
  } // food-license-route-303.test.ts
  {
    const asOf = "2026-12-16";
    const cases = [
      [
        "Allegany",
        "Belmont",
        "Allegany County Department of Health",
        "county",
        ["https://www.alleganyco.gov/departments/health/environmental-health/"],
      ],
      [
        "Cattaraugus",
        "Olean",
        "Cattaraugus County Health Department",
        "county",
        [
          "https://www.cattco.gov/health/services/environmental/activities-requiring-permits/public-food-service",
        ],
      ],
      [
        "Chenango",
        "Norwich",
        "Chenango County Division of Environmental Health",
        "county",
        ["https://www.chenangocountyny.gov/310/Food-Service-Establishments"],
      ],
      [
        "Cortland",
        "Cortland",
        "Cortland County Environmental Health",
        "county",
        ["https://www.cortlandcountyny.gov/527/Forms-Applications"],
      ],
      [
        "Genesee",
        "Batavia",
        "Genesee County Health Department",
        "county",
        [
          "https://www.geneseeny.gov/gohealth/Home/Programs-and-Services/Environmental-Health/Permitted-Facilities",
        ],
      ],
      [
        "Livingston",
        "Geneseo",
        "Livingston County Department of Health",
        "county",
        ["https://www.livingstoncountyny.gov/1016/Restaurant-Operators"],
      ],
      [
        "Madison",
        "Oneida",
        "Madison County Public Health",
        "county",
        ["https://www.madisoncounty.ny.gov/454/Permanent-Restaurants"],
      ],
      [
        "Ontario",
        "Canandaigua",
        "New York State Department of Health, Geneva District Office",
        "state",
        ["https://www.ontariocountyny.gov/196/Environmental-Health"],
      ],
      [
        "Orleans",
        "Albion",
        "Orleans County Health Department",
        "county",
        [
          "https://www.geneseeny.gov/gohealth/Home/Programs-and-Services/Environmental-Health/Permitted-Facilities",
        ],
      ],
      [
        "Oswego",
        "Oswego",
        "Oswego County Department of Health",
        "county",
        [
          "https://cms3.revize.com/revize/oswegonyhealth/Env/Food/Food%20Service%20Application_Fillable%20Form.pdf",
        ],
      ],
      [
        "Tioga",
        "Owego",
        "Tioga County Public Health",
        "county",
        ["https://tiogacountyny.gov/programs-agencies/food-service-establishments/"],
      ],
      [
        "Wayne",
        "Lyons",
        "New York State Department of Health, Geneva District Office",
        "state",
        ["https://www.ontariocountyny.gov/196/Environmental-Health"],
      ],
      [
        "Yates",
        "Penn Yan",
        "New York State Department of Health, Geneva District Office",
        "state",
        ["https://www.ontariocountyny.gov/196/Environmental-Health"],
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
    it("leaves nearby counties, NYC-specific permits and out-of-state matches unchanged", () => {
      const schoharie = evaluate(profile("Schoharie", "Schoharie"), { asOf }).items.find(permit);
      expect(schoharie?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
      const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
      expect(nyc.items).toContainEqual(
        expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
      );
      const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
      expect(pa?.url?.[0]).toContain("eriecountypa.gov");
    });
  }
}
