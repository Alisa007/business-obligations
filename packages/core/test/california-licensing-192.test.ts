import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
