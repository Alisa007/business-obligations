import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const cases = [
  [
    "Cayuga",
    "Auburn",
    "Cayuga County Environmental Health Division",
    "www.cayugacounty.gov",
    "/439/Food-Program",
  ],
  [
    "Chautauqua",
    "Jamestown",
    "Chautauqua County Health Department",
    "chautauquacountyny.gov",
    "/environmental-health/permitting",
  ],
  [
    "Chemung",
    "Elmira",
    "Chemung County Environmental Health Services",
    "www.chemungcountyny.gov",
    "/937/New-or-Prospective-Food-Service-Operator",
  ],
  [
    "Clinton",
    "Plattsburgh",
    "Clinton County Health Department",
    "clintoncountyny.gov",
    "/index.php/health/businesses/food-service-establishments",
  ],
  [
    "Niagara",
    "Lockport",
    "Niagara County Department of Health",
    "downloads.niagaracounty.gov",
    "/departments/a-f/environmental_health/food_protection_information/index.php",
  ],
  ["Oneida", "Utica", "Oneida County Health Department", "oneidacountyny.gov", "/business/"],
  [
    "Rensselaer",
    "Troy",
    "Rensselaer County Department of Health",
    "www.renscony.gov",
    "/253/Food-Service-Sanitation",
  ],
  [
    "Saratoga",
    "Saratoga Springs",
    "Saratoga County Department of Health",
    "www.saratogacountyny.gov",
    "/departments/health/environmental/food-service-establishments/",
  ],
  [
    "Schenectady",
    "Schenectady",
    "Schenectady County Environmental Health Division",
    "www.schenectadycountyny.gov",
    "/envi-health/permits",
  ],
  [
    "Tompkins",
    "Ithaca",
    "Tompkins County Whole Health",
    "www.tompkinscountyny.gov",
    "/All-Departments/Whole-Health/EH/Food-Program",
  ],
] as const;

function profile(county: string, city: string): BusinessProfile {
  return { state: "NY", county, city, entityType: "llc", naics: "722511", activities: ["food-service"] };
}

const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";

it.each(cases)(
  "links %s County restaurants directly to its county food permit instructions",
  (county, city, authority, host, path) => {
    const startup = profile(`${county} County`, city);
    const formed = { ...startup, isFormed: true };
    const result = evaluate(formed, { asOf });
    const items = result.items.filter(permit);
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item).toMatchObject({ authority, jurisdiction: "county" });
    expect(item.url).toEqual([`https://${host}${path}`]);
    const plan = planLaunch(startup, { startDate: asOf });
    expect(plan.steps.find((s) => s.item.id === item.id)?.item.url).toEqual(item.url);
    const translation = localize(result, es).items.find((i) => i.id === item.id);
    expect(translation?.title).not.toBe(item.title);
    expect(translation?.url).toEqual(item.url);
    expect(localizePlan(plan, es).steps.find((s) => s.item.id === item.id)?.item.title).toEqual(
      translation?.title,
    );
    expect(
      buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((i) => i.itemId === item.id),
    ).toBe(false);
    expect(evaluate({ ...formed, activities: [], naics: "541611" }, { asOf }).items.some(permit)).toBe(false);
  },
);

it("leaves nearby counties, NYC-specific permits and out-of-state matches unchanged", () => {
  const schoharie = evaluate(profile("Schoharie", "Schoharie"), { asOf }).items.find(permit);
  expect(schoharie?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
  const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
  expect(nyc.items).toContainEqual(
    expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
  );
  const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
  expect(pa?.url?.[0]).toContain("eriecountypa.gov");
});
