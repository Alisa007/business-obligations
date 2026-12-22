import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Pasadena",
    "Los Angeles",
    "Check the Pasadena minimum wage",
    "$18.57",
    "dos horas",
    "www.cityofpasadena.net",
    "541511",
  ],
  [
    "Malibu",
    "Los Angeles",
    "Check the Malibu minimum wage",
    "$17.91",
    "dos horas",
    "www.malibucity.org",
    "541511",
  ],
  [
    "Anaheim",
    "Orange",
    "Check whether Anaheim Measure L applies",
    "more than 25",
    "más de 25",
    "www.anaheim.net",
    "541511",
  ],
  [
    "Garden Grove",
    "Orange",
    "Check Garden Grove hotel worker safety requirements",
    "up to eight hours",
    "hasta ocho horas",
    "ggcity.org",
    "721110",
  ],
  [
    "San Diego",
    "San Diego",
    "Check San Diego's paid sick leave rules",
    "Give new hires written notice",
    "Entregue al contratar",
    "www.sandiego.gov",
    "541511",
  ],
  [
    "Richmond",
    "Contra Costa",
    "Pay at least the Richmond minimum wage",
    "up to $1.50",
    "plan médico elegible",
    "www.ci.richmond.ca.us",
    "541511",
  ],
  [
    "Foster City",
    "San Mateo",
    "Pay at least the Foster City minimum wage",
    "first 160 hours",
    "primeras 160 horas",
    "www.fostercity.org",
    "541511",
  ],
  [
    "San Carlos",
    "San Mateo",
    "Pay at least the San Carlos minimum wage",
    "business registration tax",
    "impuesto municipal de registro comercial",
    "cms3.revize.com",
    "541511",
  ],
  [
    "Fremont",
    "Alameda",
    "Pay at least the Fremont minimum wage",
    "exempts employees of nonprofit corporations",
    "corporaciones sin fines de lucro",
    "www.fremont.gov",
    "541511",
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "Check West Hollywood employee leave",
    "at least 48 for vacation",
    "48 para vacaciones",
    "www.weho.org",
    "541511",
  ],
] as const;

const window = { from: "2027-01-01", to: "2027-12-31" };

it.each(cases)(
  "shows the verified employer requirements for %s",
  (city, county, title, en, spanish, source, naics) => {
    const profile: BusinessProfile = {
      city,
      county,
      state: "CA",
      entityType: "llc",
      isFormed: true,
      formationDate: "2025-04-12",
      employeeCount: 29,
      inUnincorporatedArea: false,
      naics,
    };
    const result = evaluate(profile, { asOf: "2027-02-01" });
    const item = result.items.find((x) => x.title === title);
    expect(item?.description).toContain(en);
    expect(localize(result, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
    expect([item?.url].flat().some((url) => url && new URL(url).hostname === source)).toBe(true);
    expect(buildCalendar(profile, window).events.some((event) => event.title === title)).toBe(false);
    const outside = evaluate({ ...profile, inUnincorporatedArea: true }, { asOf: "2027-02-01" });
    expect(outside.items.some((x) => x.title === title)).toBe(false);
  },
);
