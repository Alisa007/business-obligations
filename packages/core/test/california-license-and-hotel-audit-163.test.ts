import { describe, expect, it } from "vitest";
import {
  buildCalendar,
  describePenalty,
  evaluate,
  localize,
  localizeText,
  type BusinessProfile,
} from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const options = { asOf: date };
const rows = [
  [
    "Santa Monica",
    "santa-monica.hotel-room-cleaning-workload",
    "Track Santa Monica hotel cleaning workload and premium pay",
    "3,500",
  ],
  [
    "Santa Monica",
    "santa-monica.hotel-personal-security-devices",
    "Provide personal security devices to Santa Monica hotel workers",
    "no-cost",
  ],
  [
    "Santa Monica",
    "santa-monica.hotel-public-housekeeping-training",
    "Arrange certified public housekeeping training in Santa Monica hotels",
    "120 days",
  ],
  [
    "Santa Monica",
    "santa-monica.hotel-worker-retention",
    "Check hotel worker retention after a Santa Monica ownership change",
    "90 days",
  ],
  [
    "West Hollywood",
    "west-hollywood.hotel-room-cleaning-workload",
    "Track West Hollywood hotel cleaning workload and premium pay",
    "3,500",
  ],
  [
    "West Hollywood",
    "west-hollywood.hotel-personal-security-devices",
    "Provide personal security devices to West Hollywood hotel workers",
    "at no cost",
  ],
  [
    "Long Beach",
    "long-beach.hotel-worker-panic-buttons",
    "Provide panic buttons to covered Long Beach hotel workers",
    "50 guest rooms",
  ],
] as const;
const profile = (city: string, county: string): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  inUnincorporatedArea: false,
});
const get = (p: BusinessProfile, title: string) => evaluate(p, options).items.find((i) => i.title === title);
const cal = (p: BusinessProfile) => buildCalendar(p, { from: date, to: "2027-12-31" }).events;
describe("California licenses and hotel protections (batch 163)", () => {
  it("checks San José wages for part-time workers and never adds a wage calendar event", () => {
    const p = profile("San Jose", "Santa Clara"),
      title = "Pay at least the San Jose minimum wage";
    const item = get({ ...p, employeeCount: 2, fullTimeEmployeeCount: 0 }, title);
    expect(item?.description).toContain("$18.45");
    expect(item?.description).toContain("$19.00 starting January 1, 2027");
    expect(item?.description).toContain("two hours");
    expect(localizeText(item?.description ?? "", es)).toContain("$19.00 desde el 1 de enero de 2027");
    expect(get({ ...p, employeeCount: 0, fullTimeEmployeeCount: 0 }, title)).toBeUndefined();
    expect(get({ ...p, fullTimeEmployeeCount: 2 }, title)).toBeDefined();
    expect(cal({ ...p, employeeCount: 2, fullTimeEmployeeCount: 0 }).some((e) => e.title === title)).toBe(
      false,
    );
  });
  it("keeps Oakland’s annual renewal separate from the local start-date instruction", () => {
    const p = profile("Oakland", "Alameda"),
      initial = "Apply for a new Oakland Business Tax Certificate",
      renewal = "Renew Oakland Business Tax Certificate";
    expect(get(p, initial)).toMatchObject({
      frequency: "once",
      deadline: "Within 30 days of starting business or rental activity",
    });
    expect(get(p, initial)?.nextDue).toBeUndefined();
    expect(get(p, renewal)).toMatchObject({
      frequency: "annual",
      nextDue: "2027-03-01",
      penalty: { basis: "schedule" },
    });
    expect(cal(p).filter((e) => e.title === renewal)).toHaveLength(1);
    expect(cal(p).some((e) => e.title === initial)).toBe(false);
    expect(get({ ...p, inUnincorporatedArea: true }, renewal)).toBeUndefined();
    const localized = localize(evaluate(p, options), es).items;
    expect(localized.some((x) => x.title === "Renueve el certificado tributario comercial de Oakland")).toBe(
      true,
    );
  });
  it("prints both Berkeley application penalty tiers without a misleading single-rate headline", () => {
    const p = profile("Berkeley", "Alameda"),
      title = "Apply for a new Berkeley business license";
    const item = get(p, title),
      pen = item?.penalty;
    expect(pen).toMatchObject({ basis: "schedule" });
    if (!pen) {
      throw new Error("Expected verified penalty schedule");
    }
    const text = describePenalty(pen);
    expect(text).toContain("10% after 30 days");
    expect(text).toContain("another 40% after 60 days");
    expect(localizeText(text, es)).toContain("otro 40%");
    expect(get(p, "Renew Berkeley business license tax")?.nextDue).toBe("2027-01-01");
  });
  it.each(rows)("checks %s %s as a scoped hotel obligation", (city, id, title, detail) => {
    const base = profile(city, "Los Angeles");
    const p: BusinessProfile = {
      ...base,
      employeeCount: 4,
      naics: "721110",
      ...(id.endsWith("worker-retention") ? { activities: ["hotel-change-of-control"] } : {}),
    };
    const item = get(p, title);
    expect(item).toMatchObject({
      kind: "prompt",
      jurisdiction: "city",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      cost: { basis: "free", amount: 0 },
    });
    expect(item?.description).toContain(detail);
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(localizeText(title, es)).not.toBe(title);
    expect(get({ ...p, employeeCount: 0 }, title)).toBeUndefined();
    expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
    expect(get({ ...base, employeeCount: 4, naics: "445110" }, title)).toBeUndefined();
    if (id.endsWith("worker-retention")) {
      expect(get({ ...p, activities: [] }, title)).toBeUndefined();
    }
    expect(cal(p).some((e) => e.title === title)).toBe(false);
  });
});
