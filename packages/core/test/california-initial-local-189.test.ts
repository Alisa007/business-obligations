import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Sacramento",
    "Sacramento",
    "Apply for a Sacramento Business Operations Tax certificate",
    "Pay Sacramento business operations tax",
    "https://www.cityofsacramento.gov/finance/revenue/business-operations-tax",
  ],
  [
    "Bakersfield",
    "Kern",
    "Apply for a new Bakersfield Business Tax Certificate",
    "Renew Bakersfield business tax certificate",
    "https://www.bakersfieldcity.us/business-licenses-permits-fees",
  ],
  [
    "Chula Vista",
    "San Diego",
    "Apply for a new Chula Vista business license",
    "Renew Chula Vista business license",
    "https://www.chulavistaca.gov/415/Apply-for-a-Business-License",
  ],
  [
    "Fremont",
    "Alameda",
    "Register a new Fremont business tax account",
    "Renew Fremont business tax certificate",
    "https://www.fremont.gov/government/departments/finance/revenue/business-tax",
  ],
  [
    "Irvine",
    "Orange",
    "Apply for an Irvine business license before operating",
    "Renew Irvine business license",
    "https://prism.cityofirvine.gov/s/",
  ],
  [
    "Riverside",
    "Riverside",
    "Apply for a Riverside business tax certificate and pay the initial tax",
    "Renew Riverside business tax certificate",
    "https://riversideca.gov/finance/licensefaq.asp",
  ],
  [
    "Stockton",
    "San Joaquin",
    "Obtain the initial Stockton business license",
    "Renew Stockton business license",
    "https://ecode360.com/43423458",
  ],
  [
    "Garden Grove",
    "Orange",
    "Apply for an initial Garden Grove business license",
    "Renew Garden Grove business license",
    "https://ggcity.org/finance/business-license-faqs",
  ],
  [
    "Escondido",
    "San Diego",
    "Get the initial Escondido business license before opening",
    "Renew Escondido business license",
    "https://escondido.gov/1134/Business-License",
  ],
  [
    "West Covina",
    "Los Angeles",
    "Apply for a new West Covina business license before operating",
    "Check West Covina’s calendar-year business license renewal",
    "https://westcovina.hdlgov.com/Home/Home/",
  ],
] as const;
describe("California city first-time licensing (batch 189)", () => {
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
