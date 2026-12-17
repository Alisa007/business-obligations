import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2031-03-01";
const countySeats: Record<string, string> = {
  Baker: "Baker City",
  Multnomah: "Portland",
  Lane: "Eugene",
  Marion: "Salem",
  Washington: "Hillsboro",
  Adams: "Quincy",
};
const profile = (state: BusinessProfile["state"], county: string, city?: string): BusinessProfile => ({
  state,
  county,
  city: city ?? countySeats[county],
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
});

it.each(["Baker", "Multnomah", "Lane", "Marion", "Washington"] as const)(
  "rolls the Oregon Saturday return to Monday in %s",
  (county) => {
    const p = profile("OR", county);
    const row = evaluate(p, { asOf }).items.find((i) =>
      i.title.includes("business personal property return"),
    );
    expect(row?.nextDue).toBe("2031-03-17");
    expect(
      buildCalendar(p, { from: asOf, to: "2031-03-31" }).events.find((e) =>
        e.title.includes("business personal property return"),
      )?.date,
    ).toBe("2031-03-17");
  },
);

it.each([
  [
    "OR",
    "Deschutes",
    "Bend",
    "Bend business registration",
    "https://bendoregon.gov/services/business/registration/",
  ],
  [
    "OR",
    "Marion",
    "Salem",
    "local licenses and permits",
    "https://www.cityofsalem.net/business/business-resources/licenses/determine-if-you-need-a-business-license/",
  ],
  [
    "NV",
    "Washoe",
    "Sparks",
    "local licenses and permits",
    "https://www.sparksnv.gov/services/business_licenses/business_license_process_requirements/index.php",
  ],
  [
    "NV",
    "Carson City (city)",
    "Carson",
    "local licenses and permits",
    "https://www.carsoncity.gov/government/departments-a-f/community-development/business-license-division",
  ],
  [
    "AZ",
    "Maricopa",
    "Peoria",
    "Peoria business license",
    "https://www4.citizenserve.com/Portal/PortalController?Action=showLicense&ctzPagePrefix=Portal_&installationID=24&original_contactID=0&original_iid=0",
  ],
] as const)("%s / %s / %s links to the relevant city filing authority", (state, county, city, title, url) => {
  const result = evaluate(profile(state, county, city), { asOf });
  expect(result.items.find((i) => i.title.includes(title))?.url?.[0]).toBe(url);
  if (city === "Salem") {
    expect(result.items.some((i) => i.nextDue?.endsWith("-01-30"))).toBe(false);
    expect(result.items.find((i) => i.title.includes(title))?.nextDue).toBeUndefined();
    expect(
      localize(result, es).items.some((i) =>
        i.description.includes("Salem licencia actividades específicas"),
      ),
    ).toBe(true);
  }
});

it("distinguishes Eugene specialty licenses from general licensing", () => {
  const city = evaluate(profile("OR", "Lane", "Eugene"), { asOf }).items.find((i) =>
    i.title.includes("local licenses and permits"),
  );
  expect(city?.description).toContain("does not issue a general business license");
  expect(city?.nextDue).toBeUndefined();
});

it.each([
  ["Marion", "https://www.co.marion.or.us/AO/Pages/forms.aspx"],
  ["Washington", "https://www.washingtoncountyor.gov/at/appraisal/bpp"],
])("provides a filing route in Oregon's %s county", (county, url) => {
  expect(
    evaluate(profile("OR", county), { asOf }).items.find((i) =>
      i.title.includes("business personal property return"),
    )?.url?.[0],
  ).toBe(url);
});

it("does not assign a license anniversary to Adams County's summer fee cycle", () => {
  const p = { ...profile("IL", "Adams"), activities: ["food-service"] as BusinessProfile["activities"] };
  const result = evaluate(p, { asOf });
  expect(result.items.find((i) => i.title.includes("Adams County food license"))).toMatchObject({
    deadline: "Annual fee cycle ends June 30",
  });
  expect(result.items.find((i) => i.title.includes("Adams County food license"))?.nextDue).toBeUndefined();
});
