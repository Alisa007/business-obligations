import { buildCalendar, evaluate, findCity, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

const asOf = "2027-01-01";
const cases = [
  ["El Monte", "Los Angeles", "0.5%", "0,5%", "25%", "TIT3REFI_CH3.16UNTROCTA"],
  ["Salinas", "Monterey", "0.5%", "0,5%", "25%", "PTIITHCO_CH32TA_ARTIVTROCTA"],
  ["Victorville", "San Bernardino", "0.5%", "0,5%", "25%", "TIT3REFI_CH3.12TROCTA"],
  ["Westlake Village", "Los Angeles", "0.5%", "0,5%", "25%", "ART6TALI_CH6.4TROCTA"],
  ["Patterson", "Stanislaus", "1.5%", "1,5%", "25%", "47677725"],
  ["Isleton", "Sacramento", "1%", "1%", "25%", "TITIIIREFI_CH3.16TROCTA"],
  ["Calexico", "Imperial", "legal maximum", "máximo legal", "misrepresentation", "TIT3REFI_CH3.24TROCTA"],
  ["Mission Viejo", "Orange", "1%", "1%", "50% total", "MUCO_TIT3REFI_CH3.25TROCTA"],
  ["Belmont", "San Mateo", "1%", "1%", "25%", "CICO_CH23TA_ARTIVTROCTA"],
  ["Pacifica", "San Mateo", "1%", "1%", "25%", "TIT3FI_CH7TROCTA"],
] as const;

it.each(cases)(
  "uses %s's specific municipal penalty law, not the generic estimate",
  (city, county, rate, spanishRate, additional, source) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      naics: "721110",
      activities: ["hotel", "lodging"],
      inUnincorporatedArea: false,
    };
    const seed = findCity("CA", city, county)?.items.find((x) => x.id.includes("lodging-tax-filing"));
    expect(seed).toBeDefined();
    const result = evaluate(p, { asOf });
    const i = result.items.find((x) => x.title === seed?.title && x.jurisdiction === "city");
    expect(i?.penalty?.note).toContain(rate);
    expect(i?.penalty?.note).toContain(additional);
    expect(i?.url?.some((u) => u.includes(source))).toBe(true);
    expect(i?.url?.some((u) => u.includes("gocodebook.com"))).toBe(false);
    const localized = localize(result, es).items[result.items.findIndex((x) => x.title === i?.title)];
    expect(localized?.penalty?.note).toContain(spanishRate);
    expect(localized?.penalty?.note).toContain("25%");
    if (city === "Isleton") {
      expect(i?.penalty?.note).not.toContain("another 10%");
    }
    if (city === "Mission Viejo") {
      expect(i?.penalty?.note).toContain("each further 30-day period");
    }
    if (city === "Calexico") {
      expect(i?.penalty?.note).toContain("intentional conduct");
    }
    const adjacent = evaluate({ ...p, inUnincorporatedArea: true }, { asOf });
    expect(adjacent.items.some((x) => x.title === i?.title)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541511", activities: [] }, { asOf }).items.some((x) => x.title === i?.title),
    ).toBe(false);
    const events = buildCalendar(p, { from: asOf, to: "2027-12-31" }).events;
    expect(events.some((e) => e.itemId === i?.id)).toBe(false);
    expect(toICS(events, { calendarName: "Audit" })).not.toContain(i?.title);
  },
);
