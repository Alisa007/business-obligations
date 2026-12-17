import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const subjects = [
  ["Cumberland", "Camp Hill", "Camp Hill Borough", "Hampden Township"],
  ["Cumberland", "East Pennsboro", "East Pennsboro Township", "Wormleysburg Borough"],
  ["Dauphin", "Harrisburg", "Harrisburg City", "Lower Paxton Township"],
  ["Dauphin", "Hummelstown", "Hummelstown Borough", "Derry Township"],
  ["Dauphin", "Lykens", "Lykens Borough", "Lykens Township"],
  ["Dauphin", "Paxtang", "Paxtang Borough", "Penbrook Borough"],
  ["Dauphin", "Susquehanna", "Susquehanna Township", "Middle Paxton Township"],
  ["Lawrence", "New Castle", "New Castle City", "Union Township"],
  ["Washington", "Monongahela", "Monongahela City", "Carroll Township"],
  ["Westmoreland", "Arnold", "Arnold City", "Upper Burrell Township"],
];
const asOf = "2026-12-16";
const food = (i: { title: string }) =>
  /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
    i.title,
  );

it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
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
  expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
  expect(item?.url?.[0]).toContain("Local%20Health%20Departments.pdf");
  expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
    authority,
  );
  expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
  expect(
    buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
      (e) => e.itemId === item?.id,
    ),
  ).toBe(false);
  const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
  expect(unincorporated.some(food)).toBe(true);
  expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
  expect(
    evaluate({ ...p, city: authority, isFormed: true }, { asOf })
      .items.filter(food)
      .map((i) => i.authority),
  ).toEqual([authority]);
  const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
  expect(neighboringItems.length).toBeGreaterThan(0);
  expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
  expect(evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food)).toBe(
    false,
  );
});
