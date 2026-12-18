import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { expect, it } from "vitest";

// official-source-pathways-246.test.ts
{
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
}

// official-source-pathways-247.test.ts
{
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
}

// official-source-pathways-248.test.ts
{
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
}
