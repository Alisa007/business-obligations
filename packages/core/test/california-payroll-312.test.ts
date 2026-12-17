import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-16";
const rows = [
  [
    "Long Beach",
    "Los Angeles",
    "Check the Long Beach hotel worker minimum wage",
    "For covered Long Beach hotel workers, the hourly minimum is $26.50 from July 1, 2026, $28 from July 1, 2027, and $29.50 from July 1, 2028. Check coverage at hotels with at least 100 guest rooms or suites, including certain contractors. The city-venue rule is separate.",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Check Long Beach’s city-venue concessionaire wage",
    "The covered concessionaire wage is $26.50 per hour from July 1, 2026. Notify each covered worker in writing of rate changes and update payroll by July 1. Check the concession contract for Long Beach Airport, the Convention Center or the Temporary Amphitheater; nearby work alone is not covered.",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Check Long Beach hotel sick pay",
    "For covered hotels with at least 100 guest rooms or suites, accrue five-twelfths of a paid sick day per full month, usable as earned. Pay unused local sick time at year end. Check state protections and any express collective-bargaining waiver.",
  ],
  [
    "Long Beach",
    "Los Angeles",
    "Distribute Long Beach hotel service charges",
    "Covered hotels with at least 100 guest rooms or suites must distribute service charges to the workers who provided the service in the next payroll. Do not pay these charges to supervisors or managers, retain them or credit them against minimum wages. Voluntary tips are separate.",
  ],
  [
    "Oakland",
    "Alameda",
    "Check Oakland paid sick leave",
    "Employees working at least two hours in Oakland in a week accrue one hour of paid sick leave per 30 hours worked. Apply Measure FF and any more protective state rule.",
  ],
  [
    "Oakland",
    "Alameda",
    "Distribute Oakland hospitality service charges",
    "If a covered hospitality employer collects service charges, pay them to the employees who provided the service.",
  ],
  [
    "Emeryville",
    "Alameda",
    "Check Emeryville paid sick leave",
    "For employees working at least two hours in Emeryville in a week, the city lists 48 annual hours for businesses with 55 or fewer employees in the city and 72 for 56 or more. Apply more protective state rules where required.",
  ],
  [
    "Emeryville",
    "Alameda",
    "Distribute Emeryville hospitality service charges",
    "If a covered hospitality employer collects service charges, pay the full amount to the workers who provided the service.",
  ],
  [
    "Santa Monica",
    "Los Angeles",
    "Distribute Santa Monica service charges",
    "If your business collects covered service charges, pay the workers who provided the service by the next payroll. Distribute cash charges by close of business that day; check separate rules for benefit surcharges.",
  ],
  [
    "West Hollywood",
    "Los Angeles",
    "Check West Hollywood employee leave",
    "For covered city work, full-time employees receive at least 96 paid hours annually for illness, vacation or personal needs and 80 additional unpaid sick hours after paid leave is exhausted. Check part-time accrual and approved waivers.",
  ],
] as const;
it.each(rows)("returns %s employer guidance in the correct city", (city, county, title, description) => {
  const p: BusinessProfile = {
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "721110",
    employeeCount: 3,
    ...(title.includes("concessionaire") ? { activities: ["airport-concessionaire"] } : {}),
  };
  const r = evaluate({ ...p, isFormed: true }, { asOf: date });
  const item = r.items.find((i) => i.title === title);
  expect(item).toMatchObject({ jurisdiction: "city", description });
  expect(item?.url?.some((url) => url.startsWith("https://"))).toBe(true);
  expect(localize(r, es).items.find((i) => i.id === item?.id)?.description).not.toBe(description);
  expect(planLaunch(p, { startDate: date }).steps.some((s) => s.item.id === item?.id)).toBe(true);
  expect(buildCalendar(p, { from: date, to: "2028-08-01" }).events.some((e) => e.itemId === item?.id)).toBe(
    false,
  );
  expect(evaluate({ ...p, employeeCount: 0 }, { asOf: date }).items.some((i) => i.title === title)).toBe(
    false,
  );
});
it("does not present the hotel-only Long Beach rules to an ordinary office", () => {
  const p: BusinessProfile = {
    state: "CA",
    county: "Los Angeles",
    city: "Long Beach",
    entityType: "llc",
    naics: "541511",
    employeeCount: 3,
  };
  const titles = evaluate(p, { asOf: date }).items.map((i) => i.title);
  expect(titles).not.toContain("Check Long Beach hotel sick pay");
  expect(titles).not.toContain("Distribute Long Beach hotel service charges");
});
