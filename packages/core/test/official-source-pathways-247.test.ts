import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const places = {
  KY: ["Louisville", "Jefferson"],
  WV: ["Charleston", "Kanawha"],
  IL: ["Chicago", "Cook"],
  KS: ["Topeka", "Shawnee"],
  SD: ["Sioux Falls", "Minnehaha"],
  FL: ["Miami", "Miami-Dade"],
} as const;

const profile = (state: keyof typeof places): BusinessProfile => {
  const [city, county] = places[state];
  return { state, city, county, entityType: "llc", employeeCount: 2, sellsTaxableGoods: true };
};

const asOf = "2026-12-15";
const cases = [
  ["KY", "state.sales-tax:KY", "https://revenue.ky.gov/Business/Sales-Use-Tax/Pages/default.aspx"],
  ["KY", "state.employer:KY#1", "https://revenue.ky.gov/Business/Pages/Employer-Payroll-Withholding.aspx"],
  ["WV", "state.sales-tax:WV", "https://tax.wv.gov/Business/SalesAndUseTax/Pages/SalesAndUseTax.aspx"],
  [
    "WV",
    "state.business-license:WV",
    "https://tax.wv.gov/Business/BusinessRegistration/Pages/BusinessRegistrationQuestionsAndAnswers.aspx",
  ],
  [
    "IL",
    "state.employer:IL",
    "https://ides.illinois.gov/employer-resources/taxes-reporting/are-you-a-new-employer-register.html",
  ],
  ["KS", "state.employer:KS#1", "https://www.ksrevenue.gov/kw100.html"],
  ["KS", "state.sales-tax:KS", "https://www.ksrevenue.gov/faqs-taxsales.html"],
  ["SD", "state.employer:SD", "https://dlr.sd.gov/ra/businesses/faq.aspx"],
  ["FL", "state.sales-tax:FL", "https://floridarevenue.com/taxes/taxesfees/Pages/sales_tax.aspx"],
  ["FL", "state.employer:FL", "https://floridarevenue.com/taxes/taxesfees/Pages/reemployment.aspx"],
] as const;

it.each(cases)("links the %s checklist item %s to the matching official program", (state, id, url) => {
  const item = evaluate(profile(state), { asOf }).items.find((row) => row.id === id);
  expect(item?.url).toContain(url);
  expect(item?.provenance.sources).toContain(url);
});

it("keeps the Florida reemployment quarterly calendar and its source together", () => {
  const { events } = buildCalendar(profile("FL"), { from: asOf, to: "2027-05-01" });
  expect(events).toContainEqual(
    expect.objectContaining({
      itemId: "state.employer:FL#1",
      date: "2027-04-30",
      url: ["https://floridarevenue.com/taxes/taxesfees/Pages/reemployment.aspx"],
    }),
  );
});
