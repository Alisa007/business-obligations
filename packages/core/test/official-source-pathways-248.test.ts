import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const places = {
  WI: ["Madison", "Dane"],
  SC: ["Columbia", "Richland"],
  OH: ["Columbus", "Franklin"],
  NM: ["Albuquerque", "Bernalillo"],
  AL: ["Birmingham", "Jefferson"],
  DE: ["Dover", "Kent"],
} as const;

const profile = (state: keyof typeof places): BusinessProfile => {
  const [city, county] = places[state];
  return {
    state,
    city,
    county,
    entityType: "llc",
    isFormed: true,
    formationDate: "2025-01-15",
    usesTradeName: true,
    employeeCount: 2,
    sellsTaxableGoods: true,
  };
};

const asOf = "2026-12-15";
const cases = [
  [
    "WI",
    "state.trade-name:WI",
    "https://dfi.wi.gov/Pages/BusinessServices/Trademarks/GeneralInformation.aspx",
  ],
  [
    "WI",
    "state.annual-report:WI",
    "https://dfi.wi.gov/Documents/BusinessServices/BusinessEntities/Forms/CORP5i.pdf",
  ],
  ["WI", "local.business-license:WI", "https://onestop.wi.gov/PlanMyBusiness"],
  ["WI", "state.employer:WI#1", "https://www.revenue.wi.gov/Pages/FAQS/pcs-with.aspx"],
  ["WI", "state.sales-tax:WI", "https://www.revenue.wi.gov/Pages/FAQS/pcs-seller.aspx"],
  ["SC", "state.employer:SC", "https://www.dew.sc.gov/employers/suits"],
  [
    "OH",
    "state.entity-tax:OH",
    "https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/documents/Small_Business_Tax_Guide_2026.pdf#page=23",
  ],
  [
    "NM",
    "state.entity-tax:NM",
    "https://www.tax.newmexico.gov/businesses/corporate-income-franchise-tax-overview/",
  ],
  ["AL", "state.employer:AL", "https://workforce.alabama.gov/employers/faq/"],
  ["DE", "state.trade-name:DE", "https://onestop.delaware.gov/operate_tradenames"],
] as const;

it.each(cases)("links the %s checklist item %s to the matching official program", (state, id, url) => {
  const item = evaluate(profile(state), { asOf }).items.find((row) => row.id === id);
  expect(item?.url).toContain(url);
  expect(item?.provenance.sources).toContain(url);
});

it("carries the Wisconsin annual report instructions into the calendar", () => {
  const { events } = buildCalendar(profile("WI"), { from: asOf, to: "2027-12-15" });
  expect(events).toContainEqual(
    expect.objectContaining({
      itemId: "state.annual-report:WI",
      url: ["https://dfi.wi.gov/Documents/BusinessServices/BusinessEntities/Forms/CORP5i.pdf"],
    }),
  );
});
