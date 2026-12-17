import { expect, it } from "vitest";
import {
  buildCalendar,
  evaluate,
  localize,
  localizePlan,
  planLaunch,
  toICS,
  type BusinessProfile,
} from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const profile = (county: string, city: string): BusinessProfile => ({
  state: "MI",
  county,
  city,
  entityType: "llc",
  naics: "722511",
});
const rows = [
  [
    "Barry",
    "Hastings",
    "Barry-Eaton District Health Department",
    "https://barryeatonhealth.org/restaurants-and-other-food-establishments/",
  ],
  [
    "Eaton",
    "Charlotte",
    "Barry-Eaton District Health Department",
    "https://barryeatonhealth.org/restaurants-and-other-food-establishments/",
  ],
  [
    "Branch",
    "Coldwater",
    "Branch-Hillsdale-St. Joseph Community Health Agency",
    "https://bhsj.org/food-service/",
  ],
  [
    "St. Joseph County",
    "Sturgis",
    "Branch-Hillsdale-St. Joseph Community Health Agency",
    "https://bhsj.org/food-service/",
  ],
  ["Clare", "Harrison", "Central Michigan District Health Department", "https://www.cmdhd.org/planreview"],
  [
    "Isabella",
    "Mount Pleasant",
    "Central Michigan District Health Department",
    "https://www.cmdhd.org/planreview",
  ],
  [
    "Charlevoix",
    "Charlevoix",
    "Health Department of Northwest Michigan",
    "https://nwhealth.org/food-safety/",
  ],
  ["Otsego", "Gaylord", "Health Department of Northwest Michigan", "https://nwhealth.org/food-safety/"],
  [
    "Benzie",
    "Frankfort",
    "Benzie-Leelanau District Health Department",
    "https://www.bldhd.org/food-service/",
  ],
  [
    "Leelanau",
    "Northport",
    "Benzie-Leelanau District Health Department",
    "https://www.bldhd.org/food-service/",
  ],
  [
    "Cass",
    "Dowagiac",
    "Van Buren/Cass District Health Department",
    "https://vbcassdhd.org/environmental-health/food-service-licensing/",
  ],
  [
    "Van Buren",
    "South Haven",
    "Van Buren/Cass District Health Department",
    "https://vbcassdhd.org/environmental-health/food-service-licensing/",
  ],
  [
    "Kalkaska",
    "Kalkaska",
    "District Health Department #10",
    "https://www.dhd10.org/environmental-health/food-service/establishment-licenses/",
  ],
  [
    "Manistee",
    "Manistee",
    "District Health Department #10",
    "https://www.dhd10.org/environmental-health/food-service/establishment-licenses/",
  ],
  [
    "Ottawa",
    "Holland",
    "Ottawa County Department of Public Health",
    "https://miottawa.org/health/environmental/food-services/food-service-licenses/",
  ],
  [
    "Jackson",
    "Jackson",
    "Jackson County Health Department",
    "https://mijackson.org/1150/Plan-ReviewLicensing-for-Restaurants",
  ],
] as const;
const generic = "Obtain food service establishment / health permit";
const localLicense = (i: { title: string }) =>
  i.title === generic ||
  /^Obtain (?:and renew )?.*food (?:service |establishment )?licen[cs]e/i.test(i.title);

it.each(rows)(
  "uses the one applicable local restaurant licence for %s, %s",
  (county, city, authority, url) => {
    for (const extra of [{}, { activities: ["food-service"] as const }] as const) {
      const p: BusinessProfile = {
        ...profile(county, city),
        ...(extra.activities ? { activities: [...extra.activities] } : {}),
      };
      const result = evaluate({ ...p, isFormed: true }, { asOf });
      const items = result.items.filter(localLicense);
      expect(items.map((x) => x.title)).toHaveLength(1);
      const item = items[0]!;
      expect(item).toMatchObject({ authority, jurisdiction: "county" });
      expect(item.url?.[0]).toBe(url);
      expect(localize(result, es).items.find((i) => i.id === item.id)?.url?.[0]).toBe(url);
      const start = planLaunch(p, { startDate: asOf });
      expect(start.steps.filter((step) => localLicense(step.item)).map((step) => step.item.url?.[0])).toEqual(
        [url],
      );
      expect(localizePlan(start, es).steps.some((step) => step.item.url?.[0] === url)).toBe(true);
      const { events } = buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2027-05-04" });
      const foodEvents = events.filter((event) => event.itemId === item.id);
      if (county === "Jackson") {
        expect(foodEvents.map((event) => event.date)).toEqual(["2027-04-30"]);
        expect(toICS(foodEvents)).toContain("DTSTART;VALUE=DATE:20270430");
      } else {
        expect(foodEvents).toEqual([]);
      }
    }
  },
);

it("retains the Ottawa risk-based fee and removes unrelated state charges from fixed restaurant paths", () => {
  const food = (county: string, city: string) =>
    evaluate({ ...profile(county, city), isFormed: true, activities: ["food-service"] }, { asOf }).items.find(
      localLicense,
    );
  expect(food("Ottawa", "Holland")?.cost).toMatchObject({ min: 724, max: 1001, currency: "USD" });
  expect(food("Eaton", "Charlotte")?.cost).toMatchObject({ min: 795, max: 1328 });
  expect(food("Isabella", "Mount Pleasant")?.cost).toMatchObject({ min: 410, max: 725 });
  expect(food("Jackson", "Jackson")?.cost).toEqual({ basis: "varies", currency: "USD" });
});

it("does not rewrite a retail, mobile, home, caterer or temporary pathway", () => {
  const p = profile("Ottawa", "Holland");
  for (const q of [
    { ...p, naics: "445110" },
    { ...p, naics: "722330" },
    { ...p, naics: "722320" },
    { ...p, activities: ["food-service", "community-event-food"] },
    { ...p, activities: ["food-service", "temporary-food-vendor"] },
    { ...p, activities: ["food-service", "food-truck"] },
    { ...p, activities: ["food-service", "cottage-food"], homeBased: true },
    { ...p, naics: "541611" },
    { ...p, state: "KS", county: "Ottawa", city: "Minneapolis" },
  ] as BusinessProfile[]) {
    expect(evaluate(q, { asOf }).items.some((i) => i.url?.includes(rows[14][3]))).toBe(false);
  }
});
