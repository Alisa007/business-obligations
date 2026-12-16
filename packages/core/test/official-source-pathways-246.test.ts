import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const places = {
  VA: ["Arlington", "Arlington"],
  WY: ["Cheyenne", "Laramie"],
  DE: ["Dover", "Kent"],
  ID: ["Boise", "Ada"],
  UT: ["Salt Lake City", "Salt Lake"],
  PA: ["Pittsburgh", "Allegheny"],
  FL: ["Sanford", "Seminole"],
} as const;

const profile = (state: keyof typeof places): BusinessProfile => {
  const [city, county] = places[state];
  return { state, city, county, entityType: "llc", employeeCount: 2, sellsTaxableGoods: true };
};
const asOf = "2026-12-15";
const cases = [
  [
    "VA",
    "state.employer:VA",
    "https://www.vec.virginia.gov/FAQs/employer/how-do-i-register-my-business-now-i-have-employees",
  ],
  [
    "WY",
    "state.employer:WY",
    "https://dws.wyo.gov/businesses/i-need-help-with-unemployment-insurance-for-my-business/",
  ],
  ["DE", "state.employer:DE", "https://labor.delaware.gov/divisions/unemployment-insurance/employer-faqs/"],
  ["DE", "local.business-license:DE", "https://firststeps.delaware.gov/local/"],
  [
    "DE",
    "state.sales-tax:DE",
    "https://revenue.delaware.gov/frequently-asked-questions/gross-receipts-tax-faqs/",
  ],
  ["ID", "state.employer:ID", "https://www2.labor.idaho.gov/ibrs/"],
  ["UT", "state.sales-tax:UT", "https://tax.utah.gov/business/sales-tax/sales/"],
  ["UT", "state.employer:UT", "https://jobs.utah.gov/ui/Employer/EmployerHome.aspx"],
  [
    "PA",
    "state.employer:PA#3",
    "https://business.pa.gov/operate/hiring-workers/new-hire-reporting-requirements/",
  ],
  ["FL", "local.seeded-county:FL", "https://scpafl.org/information/personal-property"],
] as const;

it.each(cases)("links the %s checklist item %s to the matching official program", (state, id, url) => {
  const item = evaluate(profile(state), { asOf }).items.find((row) => row.id === id);
  expect(item?.url).toContain(url);
  expect(item?.provenance.sources).toContain(url);
});

it("keeps the Seminole return's April 1 date and links its calendar event to the appraiser", () => {
  const { events } = buildCalendar(profile("FL"), { from: asOf, to: "2027-12-15" });
  expect(events).toContainEqual(
    expect.objectContaining({
      itemId: "local.seeded-county:FL",
      date: "2027-04-01",
      url: ["https://scpafl.org/information/personal-property"],
    }),
  );
});
