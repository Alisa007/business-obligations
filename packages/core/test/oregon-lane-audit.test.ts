import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const p: BusinessProfile = { state: "OR", county: "Lane", city: "Eugene", entityType: "llc" };

it.each([
  [true, "local.home-occupation", "Check zoning", "does not require a permit", "zonificación"],
  [false, "local.certificate-of-occupancy", "Check approved use", "new tenant", "autorizados"],
] as const)(
  "uses sourced advice for a Eugene premise (home=%s)",
  (homeBased, ruleId, title, detail, spanish) => {
    const profile = { ...p, homeBased };
    const snapshot = evaluate(profile, { asOf: "2026-12-20" });
    const item = snapshot.items.find((i) => i.ruleId === ruleId);
    expect(item?.kind).toBe("prompt");
    expect(item?.title).toContain(title);
    expect(item?.description).toContain(detail);
    expect(item?.url?.[0]).toMatch(/^https:\/\/www\.eugene-or\.gov\//);
    expect(localize(snapshot, es).items.find((i) => i.id === item?.id)?.title).toContain(spanish);
    expect(
      buildCalendar(profile, { from: "2026-12-20", to: "2027-12-31" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
  },
);

it.each([
  { ...p, city: "Springfield" },
  { ...p, inUnincorporatedArea: true },
  { ...p, county: "Multnomah" },
])("does not apply a Eugene city source to other locations", (profile) => {
  for (const homeBased of [true, false]) {
    expect(
      evaluate({ ...profile, homeBased }).items.some(
        (i) => i.authority === "Eugene Building and Permit Services",
      ),
    ).toBe(false);
  }
});

it.each([
  ["Eugene community safety payroll", { employeeCount: 1 }, "EUG-PY-1", "nómina"],
  [
    "Check Eugene’s annual self-employment",
    { entityType: "sole_proprietorship", employeeCount: 0 },
    "EUG-SE",
    "cuenta propia",
  ],
  ["Check Springfield’s activity-specific", { city: "Springfield" }, "not every business", "por actividad"],
  [
    "Check Lane County and city lodging",
    { activities: ["short-term-rental"], inUnincorporatedArea: true },
    "10%",
    "alojamiento",
  ],
  [
    "Check Lane County’s mobile food",
    { activities: ["food-truck"] },
    "seven business days",
    "licencia móvil",
  ],
  ["Register a Eugene short-term rental", { activities: ["short-term-rental"] }, "free", "corta estancia"],
  ["Check where a food truck can operate", { activities: ["food-truck"] }, "Private", "camión de comida"],
  [
    "Check annual Lane Transit self-employment",
    { entityType: "sole_proprietorship", employeeCount: 0 },
    "OR-LTD",
    "Lane Transit",
  ],
] as const)(
  "produces scoped instructions for %s without an unsupported calendar date",
  (title, overrides, detail, spanish) => {
    const profile: BusinessProfile = {
      ...p,
      ...overrides,
      ...("activities" in overrides ? { activities: [...overrides.activities] } : {}),
    } as BusinessProfile;
    const snapshot = evaluate(profile, { asOf: "2026-12-20" });
    const item = snapshot.items.find((i) => i.title.startsWith(title));
    expect(item?.kind).toBe("prompt");
    expect(item?.description?.toLowerCase()).toContain(detail.toLowerCase());
    expect(item?.url?.[0]).toMatch(/^https:\/\//);
    expect(localize(snapshot, es).items.find((i) => i.id === item?.id)?.title).toContain(spanish);
    expect(
      buildCalendar(profile, { from: "2026-12-20", to: "2027-12-31" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
  },
);

it("does not attach Eugene city filing or siting to a postal-only Eugene address", () => {
  const items = evaluate({
    ...p,
    entityType: "c_corp",
    activities: ["short-term-rental", "food-truck"],
    employeeCount: 1,
    inUnincorporatedArea: true,
  }).items;
  expect(items.some((i) => i.ruleId === "or.lane-local-checks" && i.jurisdiction === "city")).toBe(false);
  expect(
    items.filter((i) => i.ruleId === "or.lane-local-checks" && i.jurisdiction === "county"),
  ).toHaveLength(2);
});
