import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const rows = [
  ["Leelanau", "Empire", "bldhd.org", 385, 730],
  ["Charlevoix", "Charlevoix", "nwhealth.org", 675, 675],
  ["Otsego", "Gaylord", "nwhealth.org", 720, 720],
  ["Delta", "Escanaba", "phdm.org", 287, 727],
  ["Menominee", "Menominee", "phdm.org", 287, 727],
  ["Cass", "Dowagiac", "vbcassdhd.org", 460, 460],
  ["Iosco", "Tawas City", "dhd2.org", null, null],
  ["Ogemaw", "West Branch", "dhd2.org", null, null],
  ["Cheboygan", "Cheboygan", "dhd4.org", 600, 600],
  ["Alpena", "Alpena", "dhd4.org", 600, 600],
  ["Mackinac", "St. Ignace", "lmasdhd.org", null, null],
  ["Luce", "Newberry", "lmasdhd.org", null, null],
  ["Houghton", "Houghton", "wupdhd.org", 380, 680],
  ["Sanilac", "Sandusky", "revize.com", null, null],
] as const;
const permit = (i: { title: string }) =>
  /^Obtain (?:and renew )?.*food (?:service |establishment )?(?:license|licence|establishment \/ health permit)/i.test(
    i.title,
  );

it.each(rows)("routes %s fixed restaurants to verified local licensing", (county, city, source, min, max) => {
  const base: BusinessProfile = { state: "MI", county, city, entityType: "llc", naics: "722511" };
  for (const activities of [undefined, ["food-service"]]) {
    const p = { ...base, activities, isFormed: true };
    const result = evaluate(p, { asOf });
    const items = result.items.filter(permit);
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item.url?.some((url) => url.includes(source))).toBe(true);
    expect(item.jurisdiction).toBe("county");
    if (min === null) {
      expect(item.cost).toMatchObject({ basis: "varies" });
      expect(item.cost).not.toHaveProperty("min");
    } else if (min === max) {
      expect(item.cost).toMatchObject({ basis: "flat", amount: min });
    } else {
      expect(item.cost).toMatchObject({ basis: "varies", min, max });
    }
    expect(planLaunch(base, { startDate: asOf }).steps.find((s) => permit(s.item))?.item.cost).toEqual(
      item.cost,
    );
    expect(buildCalendar(p, { from: asOf, to: "2027-05-02" }).events.some((e) => e.itemId === item.id)).toBe(
      false,
    );
    if (item.deadline === "Annual licenses expire April 30.") {
      expect(item.recurrence).toBeUndefined();
      expect(localize(result, es).items.find((i) => i.id === item.id)?.deadline).toContain("30 de abril");
    }
    if (county === "Sanilac") {
      expect(item.cost.note).toMatch(/\$773 new license; \$654 renewal/);
    }
  }
});

it("replaces the unsupported fixed license anniversary without inventing a calendar entry", () => {
  const item = evaluate(
    { state: "MI", county: "Iosco", city: "Tawas City", entityType: "llc", naics: "722511", isFormed: true },
    { asOf },
  ).items.find(permit);
  expect(item?.deadline).toBe("Annual licenses expire April 30.");
  expect(item?.recurrence).toBeUndefined();
});
