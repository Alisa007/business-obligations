import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-licensing-190.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Concord",
      "Contra Costa",
      "Apply for a new Concord business license",
      "Renew a Concord business license",
      "https://www.cityofconcord.org/378/Business-Licenses",
    ],
    [
      "Temecula",
      "Riverside",
      "Apply for a new Temecula business license",
      "Renew Temecula business license",
      "https://www.temeculaca.gov/640/Business-License-Instructions",
    ],
    [
      "Folsom",
      "Sacramento",
      "Obtain a Folsom business license certificate before operating",
      "Renew the Folsom business license certificate",
      "https://www.folsom.ca.us/government/finance/business-licenses",
    ],
    [
      "Orange",
      "Orange",
      "Apply for a new City of Orange business license",
      "Renew Orange business license",
      "https://www.cityoforange.org/business/apply-for-a-business-license",
    ],
    [
      "Fullerton",
      "Orange",
      "Obtain Fullerton’s Business Registration Certificate before operating",
      "Renew Fullerton business registration certificate",
      "https://www.cityoffullerton.com/government/departments/administrative-services-finance/business-registration",
    ],
    [
      "Ventura",
      "Ventura",
      "Apply for a new City of Ventura business license",
      "Renew Ventura business license",
      "https://www.cityofventura.ca.gov/1556/Apply-for-a-Business-License",
    ],
    [
      "Costa Mesa",
      "Orange",
      "Apply for a new Costa Mesa business license",
      "Renew Costa Mesa business license",
      "https://www.costamesaca.gov/government/departments-and-divisions/finance/business-licenses/apply-renew-pay-close-my-business-license-online",
    ],
  ] as const;
  describe("California licensing and zoning (batch 190)", () => {
    it.each(rows)(
      "separates %s initial registration from renewal",
      (city, county, title, renewal, source) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          homeBased: false,
          entityType: "llc",
          naics: "541511",
        };
        const get = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
        const item = get(p).find((x) => x.title === title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          kind: "prompt",
          frequency: "once",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(source);
        expect(get(p).find((x) => x.title === renewal)?.id).not.toBe(item?.id);
        expect(get(p).some((x) => x.title === renewal)).toBe(true);
        expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(get({ ...p, inUnincorporatedArea: true }).find((x) => x.title === title)).toBeUndefined();
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
  const folsom: BusinessProfile = {
    state: "CA",
    entityType: "llc",
    city: "Folsom",
    county: "Sacramento",
    homeBased: false,
  };
  const concord: BusinessProfile = {
    state: "CA",
    entityType: "llc",
    city: "Concord",
    county: "Contra Costa",
    homeBased: true,
  };
  const richmond: BusinessProfile = {
    state: "CA",
    entityType: "llc",
    city: "Richmond",
    county: "Contra Costa",
    homeBased: false,
  };
  const truck: BusinessProfile = {
    state: "CA",
    entityType: "llc",
    city: "Carmichael",
    county: "Sacramento",
    inUnincorporatedArea: true,
    activities: ["food-truck"],
  };
  const get = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf: date }).items.find((item) => item.title === title);
  describe("Local licensing distinctions and eligibility", () => {
    it("keeps the Folsom expiration reminder separate from two cited payment dates", () => {
      const title = "Renew the Folsom business license certificate";
      const item = get(folsom, title);
      expect(item?.description).toMatch(/expires June 30.*code sets July 1.*instructions list July 31/);
      expect(localizeText(item?.description ?? "", es)).toMatch(/30 de junio.*1 de julio.*31 de julio/);
      expect(
        buildCalendar(folsom, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
          (event) => event.title === title,
        ),
      ).toMatchObject([{ date: "2027-06-30" }]);
    });

    it("limits the separate Concord application to Concord home businesses", () => {
      const title = "Submit Concord’s separate Home Based Business Application";
      expect(get(concord, title)).toMatchObject({
        kind: "prompt",
        obligationType: "home_occupation",
        jurisdiction: "city",
      });
      expect(localizeText(title, es)).not.toBe(title);
      expect(get({ ...concord, homeBased: false }, title)).toBeUndefined();
      expect(get({ ...concord, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(planLaunch(concord, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(
        true,
      );
    });

    it("exposes Richmond zoning for new commercial premises without turning it into a building permit or fixed date", () => {
      const title = "Get Richmond zoning compliance for a new commercial business license";
      const i = get(richmond, title);
      expect(i).toMatchObject({ kind: "prompt", obligationType: "zoning", jurisdiction: "city" });
      expect(i?.description).toMatch(/even when no construction is proposed/);
      expect(localizeText(title, es)).not.toBe(title);
      expect(get({ ...richmond, homeBased: true }, title)).toBeUndefined();
      expect(get({ ...richmond, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        buildCalendar(richmond, { from: date, to: "2028-01-01" }).events.some(
          (event) => event.title === title,
        ),
      ).toBe(false);
    });

    it("limits the Sacramento County special license to explicit unincorporated motorized truck operations", () => {
      const title = "Get Sacramento County’s special business license for a mobile food truck";
      const i = get(truck, title);
      expect(i).toMatchObject({ kind: "prompt", obligationType: "business_license", jurisdiction: "county" });
      expect(i?.description).toMatch(/separate from health approval.*sidewalk vendor license/);
      expect(localizeText(title, es)).not.toBe(title);
      expect(get({ ...truck, city: "Sacramento", inUnincorporatedArea: false }, title)).toBeUndefined();
      expect(get({ ...truck, inUnincorporatedArea: undefined }, title)).toBeUndefined();
      expect(get({ ...truck, activities: ["sidewalk-vending"] }, title)).toBeUndefined();
      expect(
        get(truck, "Check Sacramento County’s category D mobile food plans and inspection"),
      ).toBeDefined();
      expect(
        buildCalendar(truck, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
      ).toBe(false);
    });
  });
}

// california-licensing-191.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Hayward",
      "Alameda",
      "Apply for a new Hayward business license",
      "Renew a Hayward business license",
      "https://www.hayward-ca.gov/services/city-services/apply-business-license",
    ],
    [
      "Sunnyvale",
      "Santa Clara",
      "Obtain a Sunnyvale business license before operating",
      "Renew Sunnyvale business license tax",
      "https://www.sunnyvale.ca.gov/business-and-development/economic-development/start-and-grow-your-business/obtain-licenses-and-permits",
    ],
    [
      "Santa Clara",
      "Santa Clara",
      "Submit the initial Santa Clara New Business Tax Affidavit",
      "Renew Santa Clara business tax certificate",
      "https://www.santaclaraca.gov/our-city/departments-a-f/finance/business-tax-license/business-tax-faq",
    ],
    [
      "Antioch",
      "Contra Costa",
      "Apply for an initial Antioch business license",
      "Renew Antioch business license",
      "https://www.antiochca.gov/348/Business-License-Applications",
    ],
    [
      "Daly City",
      "San Mateo",
      "Obtain a Daly City Business License Tax Certificate before operating",
      "Renew Daly City business license",
      "https://www.dalycity.org/438/Business-License-Requirements-Applicatio",
    ],
    [
      "Torrance",
      "Los Angeles",
      "Apply for a new Torrance business license",
      "Renew Torrance business license",
      "https://www.torranceca.gov/Business/New-Business/New-Businesses/Starting-a-New-Business",
    ],
    [
      "Burbank",
      "Los Angeles",
      "Register a new Burbank business tax account",
      "Use Burbank’s new portal for business tax and license renewals",
      "https://www.burbankca.gov/web/community-development/business-tax",
    ],
    [
      "Glendale",
      "Los Angeles",
      "Obtain a Glendale Business Registration Certificate before opening",
      "Renew Glendale’s business registration before it expires",
      "https://www.glendaleca.gov/government/departments/community-development/licenses-permits-and-applications/license-and-permit-applications/business-registration-certificate",
    ],
    [
      "Santa Monica",
      "Los Angeles",
      "Apply for a new Santa Monica business license before starting",
      "Review applicable local licenses and permits in Santa Monica",
      "https://www.santamonica.gov/topic-explainers/how-to-apply-for-a-business-license",
    ],
  ] as const;
  describe("California first-time city licensing (batch 191)", () => {
    it.each(rows)(
      "separates %s initial registration from renewal",
      (city, county, title, renewal, source) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          homeBased: false,
          entityType: "llc",
          naics: "541511",
        };
        const get = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
        const item = get(p).find((x) => x.title === title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          kind: "prompt",
          frequency: "once",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(source);
        expect(get(p).find((x) => x.title === renewal)?.id).not.toBe(item?.id);
        expect(get(p).some((x) => x.title === renewal)).toBe(true);
        expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(get({ ...p, inUnincorporatedArea: true }).find((x) => x.title === title)).toBeUndefined();
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
  it("routes Glendale home businesses to the home permit rather than the commercial certificate", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Glendale",
      county: "Los Angeles",
      homeBased: true,
      entityType: "llc",
    };
    const homeTitle =
      "Get Glendale’s Home Occupation Business Permit instead of a Business Registration Certificate";
    const first = "Obtain a Glendale Business Registration Certificate before opening";
    const renew = "Renew Glendale’s business registration before it expires";
    const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
    const home = items(p).find((i) => i.title === homeTitle);
    expect(home).toMatchObject({
      kind: "prompt",
      frequency: "once",
      jurisdiction: "city",
      obligationType: "home_occupation",
    });
    expect(localizeText(home?.description ?? "", es)).not.toBe(home?.description);
    expect(items(p).filter((i) => i.title === first || i.title === renew)).toHaveLength(0);
    const commercial = items({ ...p, homeBased: false });
    expect(commercial.find((i) => i.title === homeTitle)).toBeUndefined();
    expect(commercial.filter((i) => i.title === first || i.title === renew)).toHaveLength(2);
    expect(items({ ...p, inUnincorporatedArea: true }).find((i) => i.title === homeTitle)).toBeUndefined();
    expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === homeTitle)).toBe(true);
    expect(
      buildCalendar(p, { from: date, to: "2028-01-01" }).events.some(
        (i) => i.title === homeTitle || i.title === renew,
      ),
    ).toBe(false);
  });
}

// california-licensing-192.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "Mountain View",
      "Santa Clara",
      "Apply for a new Mountain View business license",
      "Renew and pay the Mountain View business license tax",
      "https://www.mountainview.gov/our-city/departments/finance-and-administrative-services/billing/business-licenses",
    ],
    [
      "Milpitas",
      "Santa Clara",
      "Start a Milpitas business license application",
      "Pay for renewal of your Milpitas business license",
      "https://www.milpitas.gov/243/Apply",
    ],
    [
      "Livermore",
      "Alameda",
      "Apply for an initial Livermore business license",
      "Renew the Livermore business license and pay its annual tax",
      "https://www.livermoreca.gov/departments/administrative-services/finance/business-license",
    ],
    [
      "Pleasanton",
      "Alameda",
      "Apply for a new Pleasanton business license before opening",
      "Renew the Pleasanton business license and report the required figures",
      "https://www.cityofpleasantonca.gov/our-government/finance-department/business-license/",
    ],
    [
      "Dublin",
      "Alameda",
      "Apply for an initial City of Dublin business license",
      "Renew a Dublin business registration by its expiration",
      "https://www.dublin.ca.gov/1641/Do-I-Need-a-Business-License",
    ],
    [
      "Salinas",
      "Monterey",
      "Obtain the initial Salinas business license before operating",
      "Renew Salinas business license",
      "https://www.salinas.gov/Business/Business-Licenses-and-Home-Based-Business-Permits",
    ],
    [
      "El Cerrito",
      "Contra Costa",
      "Submit a new El Cerrito Business License Tax Certificate application",
      "Obtain a El Cerrito business license or tax certificate",
      "https://www.elcerrito.gov/DocumentCenter/View/23602/FY2026_2027_-Business-License-Application_FILLABLE",
    ],
  ] as const;
  describe("California first-time licensing (batch 192)", () => {
    it.each(rows)(
      "separates %s initial registration from renewal",
      (city, county, title, renewal, source) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          homeBased: false,
          entityType: "llc",
          naics: "541511",
        };
        const get = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
        const item = get(p).find((x) => x.title === title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          kind: "prompt",
          frequency: "once",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        expect(JSON.stringify(item)).toContain(source);
        expect(get(p).find((x) => x.title === renewal)?.id).not.toBe(item?.id);
        expect(get(p).some((x) => x.title === renewal)).toBe(true);
        expect(planLaunch(p, { startDate: date }).steps.some((x) => x.item.title === title)).toBe(true);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
        expect(get({ ...p, inUnincorporatedArea: true }).find((x) => x.title === title)).toBeUndefined();
        expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((x) => x.title === title)).toBe(
          false,
        );
      },
    );
  });
  const homeRows = [
    [
      "Mountain View",
      "Santa Clara",
      "Submit any required Mountain View home-business supplement",
      "https://developmentpermits.mountainview.gov/residential/home-based-business",
    ],
    [
      "Dublin",
      "Alameda",
      "Submit Dublin’s Home Occupation Supplemental Questionnaire",
      "https://dublin.ca.gov/1644/Starting-a-Home-Based-Business",
    ],
    [
      "Pleasanton",
      "Alameda",
      "File Pleasanton’s zoning application for a business in your home",
      "https://www.cityofpleasantonca.gov/our-government/community-and-economic-development/permits-forms-fees-2/",
    ],
  ] as const;
  it.each(homeRows)(
    "shows the verified %s home application for a home business only",
    (city, county, title, source) => {
      const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", homeBased: true };
      const find = (p: BusinessProfile) => evaluate(p, { asOf: date }).items.find((i) => i.title === title);
      expect(find(p)).toMatchObject({
        kind: "prompt",
        frequency: "once",
        jurisdiction: "city",
        obligationType: "home_occupation",
      });
      expect(JSON.stringify(find(p))).toContain(source);
      expect(localizeText(find(p)?.description ?? "", es)).not.toBe(find(p)?.description);
      expect(find({ ...p, homeBased: false })).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true })).toBeUndefined();
      expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(true);
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((i) => i.title === title)).toBe(
        false,
      );
    },
  );
  it("does not turn the Pleasanton initial application into a renewal date or show a speculative penalty", () => {
    const p: BusinessProfile = { state: "CA", city: "Pleasanton", county: "Alameda", entityType: "llc" };
    const i = evaluate(p, { asOf: date }).items.find(
      (i) => i.title === "Apply for a new Pleasanton business license before opening",
    );
    expect(i?.due).toBeUndefined();
    expect(i?.penalty).toBeUndefined();
    expect(i?.nextDue).toBeUndefined();
  });
  it("keeps Dublin and Pleasanton renewal penalty details with the annual renewal, not the initial filing", () => {
    const base = { state: "CA", county: "Alameda", entityType: "llc" } as const;
    const dublin = evaluate({ ...base, city: "Dublin" }, { asOf: date }).items;
    expect(
      dublin.find((i) => i.title === "Apply for an initial City of Dublin business license")?.penalty,
    ).toBeUndefined();
    expect(
      dublin.find((i) => i.title === "Renew a Dublin business registration by its expiration")?.penalty,
    ).toMatchObject({ rate: 100, percentPerMonth: 25 });
    const pleasanton = evaluate({ ...base, city: "Pleasanton" }, { asOf: date }).items;
    expect(
      pleasanton.find(
        (i) => i.title === "Renew the Pleasanton business license and report the required figures",
      )?.penalty,
    ).toMatchObject({
      rate: 50,
      note: expect.stringMatching(/25% penalty on February 1.*noncumulative 50% penalty on March 1/),
    });
  });
}
