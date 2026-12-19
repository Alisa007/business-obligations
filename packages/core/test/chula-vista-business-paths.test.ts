import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "Chula Vista",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const start = "Apply for a new Chula Vista business license";
const renew = "Renew Chula Vista business license";
const sign = "Check Chula Vista sign approvals";
const truck = "Get Chula Vista’s vehicle vending permit";
const host = "Check Chula Vista’s food truck host permit";
const premises = "Check Chula Vista tenant improvement and occupancy";
const profiles: Record<string, BusinessProfile> = {
  [start]: { ...base, isFormed: false },
  [renew]: base,
  [sign]: { ...base, hasSignage: true },
  [truck]: { ...base, activities: ["food-truck"] },
  [host]: { ...base, activities: ["food-pop-up-host"] },
  [premises]: { ...base, activities: ["tenant-improvement"] },
};
const cases = [
  [start, "out-of-city contractors", "contratistas y repartos de fuera", "415/Apply-for-a-Business-License"],
  [
    start,
    "Buyers need a new license",
    "comprador requiere licencia nueva",
    "415/Apply-for-a-Business-License",
  ],
  [
    renew,
    "renew by mail or in person, not online",
    "renueve por correo postal o en persona",
    "418/Renew-a-Business-License",
  ],
  [renew, "$4 state fee", "$4 estatales", "416/Business-License-Taxes-Fees"],
  [renew, "businesses not based at home", "negocios fuera de casa", "416/Business-License-Taxes-Fees"],
  [sign, "All signs need Planning approval", "Todo letrero requiere aprobación", "304/Sign-Permits"],
  [sign, "Temporary Sales / Signage", "formulario de ventas", "304/Sign-Permits"],
  [truck, "Apply by vending location", "Solicite por ubicación", "4829/Master-Fee-Schedule"],
  [host, "host needs a separate annual permit", "permiso anual propio", "4829/Master-Fee-Schedule"],
  [
    premises,
    "Certificate of Occupancy before opening",
    "certificado de ocupación antes de usar",
    "308/Tenant-Improvement",
  ],
] as const;
it.each(cases)("uses the official Chula Vista pathway for %s", (title, en, sp, url) => {
  const result = evaluate(profiles[title]!, { asOf: "2026-12-18" });
  const item = result.items.find((x) => x.title === title);
  const localized = localize(result, es).items.find((x) => x.id === item?.id);
  expect([item?.description, item?.cost.note].join(" ")).toContain(en);
  expect([localized?.description, localized?.cost.note].join(" ")).toContain(sp);
  expect([item?.url].flat().some((u) => u?.includes(url))).toBe(true);
  if (title === truck || title === host) {
    expect(item?.cost.amount).toBe(title === truck ? 149 : 275);
  }
});
it("does not conflate the host and truck permits or infer a date", () => {
  expect(evaluate(profiles[truck]!).items.some((x) => x.title === host)).toBe(false);
  expect(evaluate(profiles[host]!).items.some((x) => x.title === truck)).toBe(false);
  expect(
    buildCalendar(profiles[truck]!, { from: "2027-01-01", to: "2027-12-31" }).events.some(
      (x) => x.title === truck,
    ),
  ).toBe(false);
});
