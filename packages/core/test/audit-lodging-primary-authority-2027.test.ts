import { buildCalendar, evaluate, findCity, findCounty, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";
const asOf = "2027-01-01";
function profile(
  state: string,
  county: string,
  city: string,
  activities: string[] = ["hotel", "lodging"],
): BusinessProfile {
  return {
    state,
    county,
    city,
    entityType: "llc",
    isFormed: true,
    naics: "721110",
    activities,
    inUnincorporatedArea: false,
  };
}
const lodging = (p: BusinessProfile) => {
  const item = findCity(p.state ?? "", p.city ?? "", p.county)?.items.find((x) =>
    x.id.includes("lodging-tax-filing"),
  );
  return evaluate(p, { asOf }).items.find((i) => i.title === item?.title && i.jurisdiction === "city");
};
const cases = [
  ["Santa Clarita", "Los Angeles", "https://ecode360.com/48582175"],
  ["Monterey Park", "Los Angeles", "https://ecode360.com/43876160"],
  ["Lawndale", "Los Angeles", "https://ecode360.com/43962811"],
  ["Marysville", "Yuba", "https://ecode360.com/48150810"],
  ["South El Monte", "Los Angeles", "https://ecode360.com/44540777"],
  ["Manteca", "San Joaquin", "https://ecode360.com/44083330"],
] as const;
it.each(cases)("uses %s's verified late-tax charges and controlling source", (city, county, source) => {
  const p = profile("CA", county, city);
  const result = evaluate(p, { asOf });
  const item = lodging(p);
  expect(
    item?.url,
    JSON.stringify(result.items.filter((i) => i.jurisdiction === "city").map((i) => [i.id, i.title])),
  ).toContain(source);
  expect(item?.url?.some((u) => u.includes("gocodebook.com"))).toBe(false);
  expect(item?.penalty?.note).toContain("0.5% interest per month or part");
  expect(item?.penalty?.note).toContain("25% of the tax");
  expect(
    localize(result, es).items[result.items.findIndex((x) => x.title === item?.title)]?.penalty?.note,
  ).toContain("0,5% de interés");
  expect(
    localize(result, es).items[result.items.findIndex((x) => x.title === item?.title)]?.penalty?.note,
  ).toContain("25% del impuesto");
  const unrelated = evaluate({ ...p, naics: "541511", activities: [] }, { asOf });
  expect(unrelated.items.some((x) => x.title === item?.title)).toBe(false);
  expect(
    evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.some((x) => x.title === item?.title),
  ).toBe(false);
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.itemId === item?.id)).toBe(
    false,
  );
  expect(
    toICS(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events, { calendarName: "Audit" }),
  ).not.toContain(item?.title);
});
it("preserves Redlands' ordinary return while adding its distinct final payment and trust duty", () => {
  const p = profile("CA", "San Bernardino", "Redlands"),
    result = evaluate(p, { asOf }),
    i = lodging(p);
  expect(i?.description).toContain("immediately on cessation");
  expect(i?.description).toContain("in trust");
  expect(i?.url).toContain("https://codelibrary.amlegal.com/codes/redlandsca/latest/redlands_ca/0-0-0-1800");
  expect(
    localize(result, es).items[result.items.findIndex((x) => x.title === i?.title)]?.description,
  ).toContain("inmediatamente al cesar");
  expect(buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.itemId === i?.id)).toBe(
    false,
  );
});
it("separates Aliso Viejo's missing 1% monthly interest and fraud from ordinary 10% penalty", () => {
  const p = profile("CA", "Orange", "Aliso Viejo"),
    result = evaluate(p, { asOf }),
    i = lodging(p);
  expect(i?.penalty?.note).toContain("1% interest per month or part");
  expect(i?.penalty?.note).toContain("10 days after notice");
  expect(i?.penalty?.note).toContain("100% of the tax and penalties");
  expect(
    localize(result, es).items[result.items.findIndex((x) => x.title === i?.title)]?.penalty?.note,
  ).toContain("100% del impuesto y las sanciones");
  expect(i?.url?.some((u) => u.includes("gocodebook.com"))).toBe(false);
});
it("uses Rio Vista's actual municipal licensing page, not its Chamber of Commerce search", () => {
  const city = findCity("CA", "Rio Vista");
  expect(city?.sourceUrl).toContain("https://www.riovistacity.com/planning/page/business-license");
  expect(city?.sourceUrl?.some((u) => u.includes("riovista.org/search"))).toBe(false);
});
it("uses the enacted Orleans County successor and does not confuse STR registry opt-out with tax", () => {
  const p = profile("NY", "Orleans", "Albion"),
    result = evaluate(p, { asOf });
  const i = findCounty("NY", "Orleans")?.items.find((x) => x.id.endsWith(".occupancy-tax"));
  expect(i?.description).toContain("4% occupancy tax");
  expect(i?.description).toContain("January 1, 2027 through December 31, 2029");
  expect(i?.description).toContain("does not waive tax registration or collection");
  expect(i?.exemptions?.[0]).toContain("more than 30 consecutive days");
  for (const file of [
    "0902134380404347.pdf",
    "09021343803d66c8.pdf",
    "09021343803d5b99.pdf",
    "0902134380031ffb.pdf",
  ]) {
    expect(i?.url?.some((u) => u.includes(file))).toBe(true);
  }
  const matching = result.items.find((x) => x.title === i?.title);
  expect(matching?.description).toBe(i?.description);
  expect(
    evaluate({ ...p, county: "Monroe", city: "Rochester" }, { asOf }).items.some((x) => x.title === i?.title),
  ).toBe(false);
  const strResult = evaluate({ ...p, naics: "531110", activities: ["short-term-rental"] }, { asOf });
  expect(strResult.items.some((x) => x.title === i?.title)).toBe(true);
  expect(
    evaluate({ ...p, naics: "531110", activities: ["long-term-residential-rental"] }, { asOf }).items.some(
      (x) => x.title === i?.title,
    ),
  ).toBe(false);
  const localized = localize(result, es).items.find((x) => x.id === matching?.id);
  expect(localized?.description).toContain("31 de diciembre de 2029");
  expect(localized?.description).toContain("no exime del registro ni de la recaudación fiscal");
  expect(localized?.exemptions?.[0]).toContain("más de 30 días consecutivos");
  expect(
    buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) => e.itemId === matching?.id),
  ).toBe(false);
});
