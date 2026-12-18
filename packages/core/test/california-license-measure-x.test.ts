import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Solana Beach",
    "San Diego",
    "Obtain and renew a Solana Beach business certificate",
    "fee",
    "2.95% by card or $0.75",
    "2,95%",
    "https://cityofsolanabeach.ca.gov/en/business-certificates",
  ],
  [
    "Torrance",
    "Los Angeles",
    "Apply for a new Torrance business license",
    "fee",
    "$39 new-license",
    "$39",
    "master-fee-schedule-fy27-final.pdf",
  ],
  [
    "Torrance",
    "Los Angeles",
    "Renew Torrance business license",
    "description",
    "does not pay renewal until",
    "no paga la renovación",
    "/Business/Business-License",
  ],
  [
    "Torrance",
    "Los Angeles",
    "Renew Torrance business license",
    "fee",
    "do not add the per-person tax",
    "no suman el impuesto por persona",
    "/Business/Business-License",
  ],
  [
    "Oceanside",
    "San Diego",
    "Obtain and renew an Oceanside business license",
    "fee",
    "separate city administration fees",
    "cargos administrativos municipales",
    "/financial-services/business-license",
  ],
  [
    "Oceanside",
    "San Diego",
    "Obtain and renew an Oceanside business license",
    "penalty",
    "15% of tax for each later month",
    "cada mes posterior impago",
    "oceansidelibrary.org",
  ],
  [
    "Benicia",
    "Solano",
    "Obtain and renew a Benicia business license",
    "description",
    "initial statement within 30 days",
    "declaración inicial en 30 días",
    "Measure_X-_Business_License_Tax_Modernization",
  ],
  [
    "Benicia",
    "Solano",
    "Obtain and renew a Benicia business license",
    "description",
    "due February 1; unpaid tax is delinquent April 1",
    "el impuesto impago entra en mora el 1 de abril",
    "Measure_X-_Business_License_Tax_Modernization",
  ],
  [
    "Benicia",
    "Solano",
    "Obtain and renew a Benicia business license",
    "fee",
    "Marine terminals pay 3% uncapped",
    "terminales marítimas pagan el 3% sin tope",
    "Measure_X-_Business_License_Tax_Modernization",
  ],
  [
    "Benicia",
    "Solano",
    "Obtain and renew a Benicia business license",
    "fee",
    "$100,000 or less qualify for tax exemption with a sworn statement",
    "exención con declaración jurada",
    "Measure_X-_Business_License_Tax_Modernization",
  ],
] as const;

const profile = (city: string, county: string): BusinessProfile => ({
  city,
  county,
  state: "CA",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
});
it.each(cases)("surfaces %s %s %s %s %s", (city, county, title, field, expected, spanish, source) => {
  const result = evaluate(profile(city, county), { asOf: "2027-01-04" });
  const index = result.items.findIndex((item) => item.title === title);
  const item = result.items[index];
  const localized = localize(result, es).items[index];
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
  if (field === "fee") {
    expect(item?.cost.note).toContain(expected);
    expect(localized?.cost.note).toContain(spanish);
  } else if (field === "penalty") {
    expect(item?.penalty?.note).toContain(expected);
    expect(localized?.penalty?.note).toContain(spanish);
  } else {
    expect(item?.description).toContain(expected);
    expect(localized?.description).toContain(spanish);
  }
});

it("does not export Benicia’s old March reminder during the Measure X transition", () => {
  const calendar = buildCalendar(profile("Benicia", "Solano"), { from: "2027-01-01", to: "2028-12-31" });
  expect(calendar.events.some(({ itemId }) => itemId === "benicia.business-license")).toBe(false);
  expect(toICS(calendar.events)).not.toContain("SUMMARY:Obtain and renew a Benicia business license");
});
