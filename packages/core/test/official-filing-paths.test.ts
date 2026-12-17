import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const asOf = "2026-12-17";
const profile = (state: BusinessProfile["state"], county: string, city: string): BusinessProfile => ({
  state,
  county,
  city,
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
});

it.each([
  [
    "Nome (CA)",
    "Nome",
    "Nome Census Area",
    "https://dec.alaska.gov/media/g1mohbex/forms-food-food-establishment-permit-application.pdf",
  ],
  [
    "Matanuska-Susitna Borough",
    "Palmer",
    "Matanuska-Susitna Borough",
    "https://matsugov.us/articles/permit-center",
  ],
  [
    "Columbia",
    "Bloomsburg",
    "Columbia County retail food facility",
    "https://www.pa.gov/content/dam/copapwp-pagov/en/pda/documents/consumer_protection/foodsafety/retail-food/retail-foods-facilities-and-restaurants/documents/retail%20food%20facilities%20and%20restaurants%20application%20packet%20_%207.25.pdf",
  ],
])("resolves a current source for %s food businesses (%s, %s, %s)", (county, city, title, url) => {
  const p = profile(county === "Columbia" ? "PA" : "AK", county, city);
  const item = evaluate({ ...p, activities: ["food-service"] }, { asOf }).items.find(
    (candidate) => candidate.jurisdiction === "county" && candidate.title.includes(title),
  );
  expect(item?.url).toContain(url);
  expect(item?.nextDue).toBeUndefined();
});

it.each([
  ["Franklin", "Apalachicola", "https://franklincountypa.net/downloadable-forms/"],
  ["Hernando", "Brooksville", "https://tpponline.hernandopa-fl.us/"],
])("links the %s County DR-405 without changing its April deadline", (county, city, url) => {
  const p = profile("FL", county, city);
  const item = evaluate(p, { asOf }).items.find((candidate) =>
    candidate.title.includes(`File ${county} County business personal property return`),
  );
  expect(item?.url).toEqual([url]);
  expect(item?.nextDue).toBe("2027-04-01");
});

it("links Rhode Island unemployment registration to the official combined application", () => {
  const p = { ...profile("RI", "Providence", "Providence"), employeeCount: 1 };
  expect(
    evaluate(p, { asOf }).items.find(
      (item) => item.title === "Register for unemployment insurance (Rhode Island)",
    )?.url,
  ).toEqual(["https://tax.ri.gov/resources/businesses/registration"]);
});

it("links Washington trade names to the Department of Revenue registration instructions", () => {
  const p = { ...profile("WA", "Thurston", "Lacey"), usesTradeName: true };
  expect(
    evaluate(p, { asOf }).items.find((item) => item.title.startsWith("Register assumed name / DBA"))?.url,
  ).toEqual(["https://dor.wa.gov/manage-business/grow-business/register-trade-names"]);
});

it("links Washington cities without a dedicated endorsement rule to the directory", () => {
  const p = profile("WA", "Snohomish", "Granite Falls");
  expect(
    evaluate(p, { asOf }).items.find((item) => item.title.startsWith("City business license endorsement"))
      ?.url,
  ).toEqual(["https://dor.wa.gov/manage-business/city-endorsements"]);
});

it("does not require or calendar a repealed Ocala city business tax receipt", () => {
  const p = profile("FL", "Marion", "Ocala");
  const items = evaluate(p, { asOf }).items;
  expect(items.filter((item) => /business tax receipt/i.test(item.title))).toEqual([]);
  expect(items).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        title: "File Marion County business personal property return",
      }),
    ]),
  );
  expect(
    buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.filter((event) =>
      /business tax receipt/i.test(event.title),
    ),
  ).toEqual([]);
});

it("removes the Marion County obligation but still prompts for unverified city requirements", () => {
  const isReceipt = (item: { title: string }) => /business tax receipt/i.test(item.title);
  const unincorporated = { ...profile("FL", "Marion", "Ocala"), inUnincorporatedArea: true };
  expect(evaluate(unincorporated, { asOf }).items.filter(isReceipt)).toEqual([]);
  expect(evaluate(profile("FL", "Marion", "Belleview"), { asOf }).items.filter(isReceipt)).toEqual([
    expect.objectContaining({
      title: "Check whether a city business tax receipt is required",
      kind: "prompt",
      jurisdiction: "city",
      url: ["https://www.mariontax.com/occupational-licenses"],
    }),
  ]);
  expect(
    evaluate(profile("FL", "Orange", "Orlando"), { asOf }).items.some((item) =>
      item.title.startsWith("County and city Local Business Tax Receipt"),
    ),
  ).toBe(true);
});
