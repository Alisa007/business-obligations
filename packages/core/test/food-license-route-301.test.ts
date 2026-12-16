import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const cases = [
  [
    "Albany",
    "Albany",
    "Albany County Department of Health",
    "www.albanycountyny.gov",
    "/environmental-health-forms",
  ],
  [
    "Dutchess",
    "Poughkeepsie",
    "Dutchess County Department of Health",
    "apps.dutchessny.gov",
    "/health-permits",
  ],
  [
    "Erie",
    "Buffalo",
    "Erie County Department of Health",
    "www3.erie.gov",
    "/envhealth/how-open-food-service-establishment",
  ],
  ["Monroe", "Rochester", "Monroe County Department of Public Health", "www.monroecounty.gov", "/eh-food"],
  [
    "Nassau",
    "Long Beach",
    "Nassau County Department of Health",
    "www.nassaucountyny.gov",
    "/3029/Food-Protection",
  ],
  [
    "Onondaga",
    "Syracuse",
    "Onondaga County Health Department",
    "onondaga.gov",
    "/health-env/food-protection/",
  ],
  [
    "Orange",
    "Goshen",
    "Orange County Department of Health",
    "www.orangecountyny.gov",
    "/539/Applications-Forms-Permits-Documents",
  ],
  ["Putnam", "Carmel", "Putnam County Department of Health", "putnamcountyny.gov", "/health/environmental"],
  [
    "Suffolk",
    "Riverhead",
    "Suffolk County Department of Health Services",
    "suffolkcountyny.gov",
    "/Departments/Health-Services/Public-Health-Protection/Food-Protection",
  ],
  [
    "Ulster",
    "Kingston",
    "Ulster County Department of Health",
    "www.ulstercountyny.gov",
    "/Departments/Health/Environmental-Health-Division/Food-Safety/Food-Service-Permits",
  ],
] as const;

function profile(county: string, city: string): BusinessProfile {
  return { state: "NY", county, city, entityType: "llc", naics: "722511", activities: ["food-service"] };
}

const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";

it.each(cases)(
  "links %s County restaurants directly to the current food permit process",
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
  const rockland = evaluate(profile("Rockland", "New City"), { asOf }).items.find(permit);
  expect(rockland?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
  const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
  expect(nyc.items).toContainEqual(
    expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
  );
  const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
  expect(pa?.url?.[0]).toContain("eriecountypa.gov");
});
