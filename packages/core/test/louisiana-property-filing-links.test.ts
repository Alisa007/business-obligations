import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  ["Caddo Parish", "Shreveport", "https://www.caddoassessor.org/Home/FormLinks"],
  ["East Baton Rouge Parish", "Baton Rouge", "https://www.ebrpa.org/business-reporting/"],
  ["Lafourche", "Thibodaux", "https://www.lpao.net/resources/"],
  ["Morehouse", "Bastrop", "https://www.mpassess.org/Home/FormsLinks"],
  ["Orleans", "New Orleans", "https://www.nolaassessor.com/forms/"],
  ["Rapides", "Alexandria", "https://www.rapidesassessor.org/"],
  ["St. Martin", "St. Martinville", "https://www.stmartinassessor.org/ppmaintenance"],
  ["St. Tammany", "Covington", "https://stpao.org/personal-property/"],
  ["Tangipahoa", "Hammond", "https://tangiassessor.com/personal-property"],
  ["West Baton Rouge", "Port Allen", "https://www.wbrassessor.org/wbr-parish-assessor-forms/"],
] as const;

const asOf = "2026-12-17";
it.each(cases)("links the LAT-5 return to the %s Parish assessor", (county, city, url) => {
  const profile: BusinessProfile = {
    state: "LA",
    county,
    city,
    entityType: "llc",
    isFormed: true,
    inUnincorporatedArea: false,
  };
  const item = evaluate(profile, { asOf }).items.find(
    (candidate) =>
      candidate.jurisdiction === "county" && candidate.title.includes("business personal property return"),
  );
  expect(item?.url).toEqual([
    url,
    "https://www.legis.la.gov/legis/LawPrint.aspx?d=101589",
    "https://stax.latax.la.gov/API//v1/UploadDocuments/853",
  ]);
  expect(item?.nextDue).toBeUndefined();
  expect(
    buildCalendar(profile, { from: asOf, to: "2027-12-31" }).events.map((event) => event.title),
  ).not.toContain(item?.title);
});
