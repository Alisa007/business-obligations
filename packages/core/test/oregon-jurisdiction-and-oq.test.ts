import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { LOCAL_JURISDICTIONS } from "../src/data";
import { es } from "../src/locales/es";

it("seeds the same Oregon Albany across both counties, retaining separate county filings", () => {
  const entry = LOCAL_JURISDICTIONS.find((j) => j.state === "OR" && j.city === "Albany");
  expect(entry?.counties).toEqual(["Linn", "Benton"]);
  for (const county of ["Linn", "Benton"]) {
    const result = evaluate({ entityType: "llc", state: "OR", city: "Albany", county });
    const property = result.items.find(
      (i) => i.title.includes("business personal property") && i.jurisdiction === "county",
    );
    expect(property?.authority).toContain(county);
  }
});

it.each([
  ["Lane", "Eugene", "Lane Transit District"],
  ["Multnomah", "Portland", "TriMet"],
  ["Washington", "Hillsboro", "TriMet"],
  ["Clackamas", "Lake Oswego", "TriMet"],
])("rolls the %s district OQ weekend dates in the plan and iCalendar", (county, city, name) => {
  const p: BusinessProfile = { state: "OR", county, city, entityType: "llc", employeeCount: 1 };
  const { result, events } = buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" });
  const item = result.items.find(
    (i) => i.jurisdiction === "county" && i.title.includes(name) && i.title.includes("payroll tax"),
  );
  expect(item?.nextDue).toBe("2027-02-01");
  const dates = events.filter((event) => event.itemId === item?.id);
  expect(dates.map((event) => event.date)).toEqual(["2027-02-01", "2027-04-30", "2027-08-02", "2027-11-01"]);
  const ics = toICS(dates, { calendarName: "Oregon district filings" });
  for (const date of ["20270201", "20270430", "20270802", "20271101"]) {
    expect(ics).toContain("DTSTART;VALUE=DATE:" + date);
  }
  for (const date of ["20270131", "20270731", "20271031"]) {
    expect(ics).not.toContain("DTSTART;VALUE=DATE:" + date);
  }
});

it("uses the current Lane employer rate and checks where employees work", () => {
  const p: BusinessProfile = {
    state: "OR",
    county: "Lane",
    city: "Springfield",
    entityType: "llc",
    employeeCount: 1,
  };
  const snapshot = evaluate(p);
  const item = snapshot.items.find(
    (i) => i.title.includes("Lane Transit District") && i.jurisdiction === "county",
  );
  expect(item?.description).toContain("0.80%");
  expect(item?.description).toContain("work performed inside");
  expect(item?.description).not.toContain("0.79%");
  expect(localize(snapshot, es).items.find((i) => i.id === item?.id)?.description).toContain("Desde 2026");
  expect(item?.url?.some((url) => url.includes("combined-payroll_211-155-2_2026.pdf"))).toBe(true);
});

it.each([
  ["Check Albany’s activity-specific", { city: "Albany", county: "Benton" }, "door-to-door", "por actividad"],
  [
    "Check whether Bend business registration",
    { city: "Bend", county: "Deschutes" },
    "32 hours",
    "negocio en Bend",
  ],
  [
    "Check Salem’s home occupation",
    { city: "Salem", county: "Polk", homeBased: true },
    "Live Work",
    "negocios en casa",
  ],
  [
    "Check Deschutes County’s secondhand",
    { city: "Bend", county: "Deschutes", inUnincorporatedArea: true, activities: ["antiques"] },
    "$25",
    "artículos usados",
  ],
  [
    "Check Bend short-term rental",
    { city: "Bend", county: "Deschutes", activities: ["short-term-rental"] },
    "500-foot",
    "corta estancia",
  ],
  [
    "Check Salem’s short-term rental license",
    { city: "Salem", county: "Marion", activities: ["short-term-rental"] },
    "95 days",
    "corta estancia",
  ],
  [
    "Check Salem’s monthly lodging",
    { city: "Salem", county: "Polk", activities: ["short-term-rental"] },
    "9% occupancy tax",
    "cargo turístico",
  ],
] as const)("shows conditional bilingual guidance for %s", (title, location, detail, spanish) => {
  const profile: BusinessProfile = {
    state: "OR",
    entityType: "llc",
    ...location,
    ...("activities" in location ? { activities: [...location.activities] } : {}),
  } as BusinessProfile;
  const { result, events } = buildCalendar(profile, { from: "2026-12-20", to: "2027-12-31" });
  const item = result.items.find((i) => i.title.startsWith(title));
  expect(item?.kind).toBe("prompt");
  expect(item?.description).toContain(detail);
  expect(item?.url?.[0]).toMatch(/^https:\/\//);
  expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).toContain(spanish);
  expect(events.some((e) => e.itemId === item?.id)).toBe(false);
});

it("does not mix city and county permit programs for Bend addresses", () => {
  const p: BusinessProfile = {
    state: "OR",
    county: "Deschutes",
    city: "Bend",
    entityType: "llc",
    activities: ["antiques", "short-term-rental"],
  };
  const inside = evaluate({ ...p, inUnincorporatedArea: false }).items;
  const outside = evaluate({ ...p, inUnincorporatedArea: true }).items;
  expect(inside.some((i) => i.title.startsWith("Check Bend short-term rental"))).toBe(true);
  expect(inside.some((i) => i.title.startsWith("Check Deschutes County’s secondhand"))).toBe(false);
  expect(outside.some((i) => i.title.startsWith("Check Deschutes County’s secondhand"))).toBe(true);
  expect(
    outside.some(
      (i) =>
        i.title.startsWith("Check Bend short-term rental") ||
        i.title.startsWith("Check whether Bend business registration"),
    ),
  ).toBe(false);
});
