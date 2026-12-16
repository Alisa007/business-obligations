import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const subjects = [
  ["Beaver", "Ambridge"],
  ["Beaver", "Beaver"],
  ["Beaver", "Conway"],
  ["Beaver", "Monaca"],
  ["Carbon", "Bowmanstown"],
  ["Carbon", "Jim Thorpe"],
  ["Carbon", "Lansford"],
  ["Carbon", "Lehighton"],
  ["Carbon", "Palmerton"],
  ["Carbon", "Weatherly"],
];
const asOf = "2026-12-16";
const food = (i: { title: string }) =>
  /food service establishment \/ health permit|retail food facility license/i.test(i.title);

it.each(subjects)("routes %s County's %s Borough to one city food license", (county, city) => {
  const p: BusinessProfile = {
    state: "PA",
    county,
    city,
    inUnincorporatedArea: false,
    naics: "722511",
    entityType: "llc",
    activities: ["food-service"],
  };
  const result = evaluate({ ...p, isFormed: true }, { asOf });
  const items = result.items.filter(food);
  expect(items).toHaveLength(1);
  const item = items[0];
  expect(item).toMatchObject({ authority: `${city} Borough`, jurisdiction: "city" });
  expect(item?.url?.[0]).toContain("Local%20Health%20Departments.pdf");
  expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
    `${city} Borough`,
  );
  expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
  expect(
    buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
      (e) => e.itemId === item?.id,
    ),
  ).toBe(false);
  expect(
    evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items.some(
      (i) => i.authority === "Pennsylvania Department of Agriculture" && food(i),
    ),
  ).toBe(true);
  expect(
    evaluate({ ...p, city: `${city} Borough`, isFormed: true }, { asOf })
      .items.filter(food)
      .map((i) => i.authority),
  ).toEqual([`${city} Borough`]);
  expect(evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food)).toBe(
    false,
  );
});
