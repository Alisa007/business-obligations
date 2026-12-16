import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const cases = [
  [
    "Allegany",
    "Belmont",
    "Allegany County Department of Health",
    "county",
    ["https://www.alleganyco.gov/departments/health/environmental-health/"],
  ],
  [
    "Cattaraugus",
    "Olean",
    "Cattaraugus County Health Department",
    "county",
    ["https://www.cattco.gov/health/services/environmental/activities-requiring-permits/public-food-service"],
  ],
  [
    "Chenango",
    "Norwich",
    "Chenango County Division of Environmental Health",
    "county",
    ["https://www.chenangocountyny.gov/310/Food-Service-Establishments"],
  ],
  [
    "Cortland",
    "Cortland",
    "Cortland County Environmental Health",
    "county",
    ["https://www.cortlandcountyny.gov/527/Forms-Applications"],
  ],
  [
    "Genesee",
    "Batavia",
    "Genesee County Health Department",
    "county",
    [
      "https://www.geneseeny.gov/gohealth/Home/Programs-and-Services/Environmental-Health/Permitted-Facilities",
    ],
  ],
  [
    "Livingston",
    "Geneseo",
    "Livingston County Department of Health",
    "county",
    ["https://www.livingstoncountyny.gov/1016/Restaurant-Operators"],
  ],
  [
    "Madison",
    "Oneida",
    "Madison County Public Health",
    "county",
    ["https://www.madisoncounty.ny.gov/454/Permanent-Restaurants"],
  ],
  [
    "Ontario",
    "Canandaigua",
    "New York State Department of Health, Geneva District Office",
    "state",
    ["https://www.ontariocountyny.gov/196/Environmental-Health"],
  ],
  [
    "Orleans",
    "Albion",
    "Orleans County Health Department",
    "county",
    [
      "https://www.geneseeny.gov/gohealth/Home/Programs-and-Services/Environmental-Health/Permitted-Facilities",
    ],
  ],
  [
    "Oswego",
    "Oswego",
    "Oswego County Department of Health",
    "county",
    [
      "https://cms3.revize.com/revize/oswegonyhealth/Env/Food/Food%20Service%20Application_Fillable%20Form.pdf",
    ],
  ],
  [
    "Tioga",
    "Owego",
    "Tioga County Public Health",
    "county",
    ["https://tiogacountyny.gov/programs-agencies/food-service-establishments/"],
  ],
  [
    "Wayne",
    "Lyons",
    "New York State Department of Health, Geneva District Office",
    "state",
    ["https://www.ontariocountyny.gov/196/Environmental-Health"],
  ],
  [
    "Yates",
    "Penn Yan",
    "New York State Department of Health, Geneva District Office",
    "state",
    ["https://www.ontariocountyny.gov/196/Environmental-Health"],
  ],
] as const;

function profile(county: string, city: string): BusinessProfile {
  return { state: "NY", county, city, entityType: "llc", naics: "722511", activities: ["food-service"] };
}

const permit = (i: { title: string }) => i.title === "Obtain food service establishment / health permit";

it.each(cases)(
  "links %s County restaurants to the responsible food permit office",
  (county, city, authority, jurisdiction, urls) => {
    const startup = profile(`${county} County`, city);
    const formed = { ...startup, isFormed: true };
    const result = evaluate(formed, { asOf });
    const items = result.items.filter(permit);
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item).toMatchObject({ authority, jurisdiction });
    expect(item.url).toEqual(urls);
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
