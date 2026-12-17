import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const subjects = [
  ["McKean", "Bradford", "Bradford City", "Bradford Township"],
  ["McKean", "Kane", "Kane Borough", "Wetmore Township"],
  ["Northumberland", "Northumberland", "Northumberland Borough", "Point Township"],
  ["Northumberland", "Shamokin", "Shamokin City", "Shamokin Township"],
  ["Northumberland", "Sunbury", "Sunbury City", "Upper Augusta Township"],
  ["Schuylkill", "Frackville", "Frackville Borough", "West Mahanoy Township"],
  ["Schuylkill", "Minersville", "Minersville Borough", "Branch Township"],
  ["Schuylkill", "Pottsville", "Pottsville City", "Norwegian Township"],
  ["Schuylkill", "Schuylkill Haven", "Schuylkill Haven Borough", "North Manheim Township"],
  ["Schuylkill", "Shenandoah", "Shenandoah Borough", "East Union Township"],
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
  expect(item?.url?.some((url) => url.includes("Local%20Health%20Departments.pdf"))).toBe(true);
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
