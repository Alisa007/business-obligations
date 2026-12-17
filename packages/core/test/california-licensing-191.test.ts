import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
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
