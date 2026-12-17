import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
  it.each(rows)("separates %s initial registration from renewal", (city, county, title, renewal, source) => {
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
  });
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
      buildCalendar(richmond, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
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
    expect(get(truck, "Check Sacramento County’s category D mobile food plans and inspection")).toBeDefined();
    expect(
      buildCalendar(truck, { from: date, to: "2028-01-01" }).events.some((event) => event.title === title),
    ).toBe(false);
  });
});
