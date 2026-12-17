import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const cases = [
  [
    "Columbia",
    "Hudson",
    "Columbia County Department of Health",
    "county",
    [
      "https://www.columbiacountyny.gov/DocumentCenter/View/2795/Application-Packet---Full-Service-Food-9-29-26",
    ],
  ],
  [
    "Delaware",
    "Delhi",
    "New York State Department of Health, Oneonta District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Essex",
    "Elizabethtown",
    "New York State Department of Health, Saranac Lake District Office",
    "state",
    ["https://health.essexcountyny.gov/about-us/"],
  ],
  [
    "Franklin",
    "Malone",
    "New York State Department of Health, Saranac Lake District Office",
    "state",
    ["https://health.essexcountyny.gov/about-us/"],
  ],
  [
    "Fulton",
    "Gloversville",
    "New York State Department of Health, Herkimer District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Greene",
    "Catskill",
    "New York State Department of Health, Oneonta District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Hamilton",
    "Lake Pleasant",
    "New York State Department of Health, Saranac Lake District Office",
    "state",
    ["https://health.essexcountyny.gov/about-us/"],
  ],
  [
    "Herkimer",
    "Herkimer",
    "New York State Department of Health, Herkimer District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Jefferson",
    "Watertown",
    "New York State Department of Health, Watertown District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Lewis",
    "Lowville",
    "New York State Department of Health, Watertown District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Montgomery",
    "Amsterdam",
    "New York State Department of Health, Herkimer District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Otsego",
    "Oneonta",
    "New York State Department of Health, Oneonta District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Schuyler",
    "Watkins Glen",
    "New York State Department of Health, Hornell District Office",
    "state",
    ["https://www.steubencountyny.gov/296/Environmental-Services"],
  ],
  [
    "St. Lawrence",
    "Canton",
    "New York State Department of Health, Canton District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Steuben",
    "Hornell",
    "New York State Department of Health, Hornell District Office",
    "state",
    ["https://www.steubencountyny.gov/296/Environmental-Services"],
  ],
  [
    "Sullivan",
    "Monticello",
    "New York State Department of Health, Middletown District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/press/releases/2023/2023-03-13_new_office_location.htm"],
  ],
  [
    "Warren",
    "Glens Falls",
    "New York State Department of Health, Glens Falls District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Washington",
    "Hudson Falls",
    "New York State Department of Health, Glens Falls District Office",
    "state",
    ["https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm"],
  ],
  [
    "Wyoming",
    "Warsaw",
    "Wyoming County Health Department, Environmental Health",
    "county",
    ["https://www.wyomingcountyny.gov/239/Food-Service"],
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
    if (jurisdiction === "state") {
      expect(item.jurisdictionId).toBe("US-NY");
    }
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

it("leaves unmapped and already-correct county offices, NYC and other states unchanged", () => {
  const schoharie = evaluate(profile("Schoharie", "Schoharie"), { asOf }).items.find(permit);
  expect(schoharie?.url).toEqual(["https://www.ny.gov/services/start-business-new-york-state"]);
  const saratoga = evaluate(profile("Saratoga", "Saratoga Springs"), { asOf }).items.find(permit);
  expect(saratoga?.authority).toBe("Saratoga County Department of Health");
  expect(saratoga?.jurisdiction).toBe("county");
  const nyc = evaluate(profile("New York", "Manhattan"), { asOf });
  expect(nyc.items).toContainEqual(
    expect.objectContaining({ title: "Get a NYC food service establishment permit" }),
  );
  const pa = evaluate({ ...profile("Erie", "Erie"), state: "PA" }, { asOf }).items.find(permit);
  expect(pa?.url?.[0]).toContain("eriecountypa.gov");
});
