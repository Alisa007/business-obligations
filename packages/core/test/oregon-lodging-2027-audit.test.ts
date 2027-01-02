import { buildCalendar, evaluate, findCity, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { withZip, lookupZip } from "../src/zip-entry";
import dutyRows from "../data/duties/OR.json";
import countyRows from "../data/counties/OR.json";
import sources from "../data/sources/OR.json";
import enLocal from "../src/locales/en/messages/local.json";
import enLodging from "../src/locales/en/messages/lodging.json";
import esLodging from "../src/locales/es/messages/lodging.json";
import enCommon from "../src/locales/en/messages/common.json";
import esLocal from "../src/locales/es/messages/local.json";
import esCommon from "../src/locales/es/messages/common.json";
import { expect, it } from "vitest";
const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  isFormed: true,
  employeeCount: 1,
  activities: ["hotel"],
};
const asOf = "2027-01-02";
const ids = [
  "transient-lodging-return-237",
  "lodging-audit-collector",
  "lodging-audit-registration",
  "lodging-audit-trust",
  "lodging-audit-penalties",
  "lodging-audit-tax-base",
  "lodging-audit-exemptions",
  "lodging-audit-property-report",
];
const isState = (i: { id: string }) => ids.some((k) => i.id === "state.duties:OR:or." + k);
const stateFound = (p: BusinessProfile, date = asOf) => evaluate(p, { asOf: date }).items.filter(isState);
const registry = sources as Record<string, string>;
const en = { ...enCommon, ...enLodging, ...enLocal } as Record<string, string>;
const esMsgs = { ...esCommon, ...esLodging, ...esLocal } as Record<string, { text: string; of: string }>;
const keyFor = (val: string | undefined) => Object.keys(en).find((k) => en[k] === val);
it.each(ids)("matches exact bilingual state lodging %s source and dates", (k) => {
  const r = evaluate(base, { asOf }),
    loc = localize(r, es);
  const i = r.items.find((x) => x.id === "state.duties:OR:or." + k);
  const row = dutyRows.find((x) => x.id === k);
  expect(i?.title).toBe(row?.title);
  expect(i?.description).toBe(row?.description);
  expect(i?.url).toEqual(row?.sources.map((x) => registry[x]));
  expect(i?.url?.length).toBeGreaterThanOrEqual(2);
  expect(i?.kind).toBe("prompt");
  expect(i?.verificationLevel).toBe("requirement");
  expect(i?.frequency).toBe("ongoing");
  expect(i?.nextDue).toBeUndefined();
  const localized = loc.items.find((x) => x.id === i?.id);
  expect(localized?.title).toBe(esMsgs[keyFor(i?.title) ?? ""]?.text);
  expect(localized?.description).toBe(esMsgs[keyFor(i?.description) ?? ""]?.text);
  expect(localized?.url).toEqual(i?.url);
});
it.each([
  "hotel",
  "motel",
  "bed-and-breakfast",
  "lodging",
  "short-term-rental",
  "short-term-vacation-rental",
  "campground",
  "rv-park",
  "or-transient-lodging-intermediary",
  "or-transient-lodging-collector",
])("recognizes actual Oregon lodging role %s", (role) => {
  const p = { ...base, activities: [role] };
  expect(stateFound(p)).toHaveLength(8);
  expect(new Set(stateFound(p).map((i) => i.id)).size).toBe(8);
  expect(
    buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.filter((i) =>
      ids.some((k) => i.itemId === "state.duties:OR:or." + k),
    ),
  ).toHaveLength(0);
  expect(planLaunch(p, { startDate: asOf }).result.items.filter(isState)).toHaveLength(8);
});
it.each<BusinessProfile>([
  { ...base, activities: [], naics: "541511" },
  { ...base, state: "WA", city: "Seattle", county: "King" },
  { ...base, state: "WA", city: "Seattle", county: "King", multistate: [{ state: "OR", salesUsd: 100000 }] },
  { ...base, state: "WA", city: "Seattle", county: "King", multistate: [{ state: "OR", employeeCount: 1 }] },
])("does not infer Oregon lodging tax from unrelated profile %#", (p) =>
  expect(stateFound(p)).toHaveLength(0),
);
it.each(["or-transient-lodging-intermediary", "or-transient-lodging-collector"])(
  "applies actual Oregon-specific collector roles without workplace, and no other synthetic OR duties %s",
  (role) => {
    const p = { ...base, state: "WA", county: "King", city: "Seattle", activities: [role], employeeCount: 0 };
    const r = evaluate(p, { asOf });
    expect(r.items.filter(isState)).toHaveLength(8);
    expect(r.items.filter((i) => i.jurisdiction === "state" && i.state === "OR").every(isState)).toBe(true);
  },
);
it("reports the stay-ending quarter and transition, not the prepaid booking quarter, without guessed ICS", () => {
  const i = stateFound(base).find((x) => x.id.endsWith("transient-lodging-return-237"));
  expect(i?.description).toContain("occupancy that ended");
  expect(i?.description).toContain("regardless of booking or advance-payment date");
  expect(i?.description).toContain("1.5%");
  expect(i?.description).toContain("2.75%");
  expect(i?.description).toContain("April 29, 2027");
  const fee = stateFound(base).find((x) => x.id.endsWith("lodging-audit-trust"));
  expect(fee?.description).toContain("$5 retained and $95 remitted");
  expect(toICS(buildCalendar(base, { from: asOf, to: "2027-12-31" }).events)).not.toContain(
    "File Oregon’s state transient lodging tax return",
  );
});
it("selects the city Bandon only in exact existing ZIP/profile context, without adding city seed", () => {
  expect(findCity("OR", "Bandon", "Coos")).toBeUndefined();
  expect(lookupZip("97411")).toEqual({ zip: "97411", state: "OR", city: "Bandon", county: "Coos" });
  const p = withZip({ zip: "97411", entityType: "llc", activities: ["hotel"], isFormed: true });
  const r = evaluate(p, { asOf });
  const i = r.items.find((x) => x.id.includes("bandon-lodging"));
  expect(i?.jurisdiction).toBe("city");
  expect(i?.authority).toBe("City of Bandon Finance");
  expect(i?.description).toContain("12%");
  expect(localize(r, es).items.find((x) => x.id === i?.id)?.description).toBe(
    esMsgs["or-bandon-2027-lodging-description"]?.text,
  );
  for (const unrelated of [
    { ...base, city: "Bandon", county: "Coos", inUnincorporatedArea: true },
    { ...base, city: "Coos Bay", county: "Coos" },
    { ...base, city: "Bandon", county: "Coos", activities: [], naics: "541511" },
    { ...base, city: "Bandon", county: "Curry" },
  ]) {
    expect(evaluate(unrelated, { asOf }).items.some((x) => x.id.includes("bandon-lodging"))).toBe(false);
  }
  expect(
    buildCalendar(p, { from: asOf, to: "2027-12-31" }).events.some((e) =>
      e.itemId.includes("bandon-lodging"),
    ),
  ).toBe(false);
});
it("updates county Sherwood city rate without treating its tax as the county rate", () => {
  const p = { ...base, city: "Sherwood", county: "Washington" };
  const r = evaluate(p, { asOf });
  const i = r.items.find((x) => x.title === "Check Washington County lodging tax and city returns");
  expect(i?.description).toContain("county lodging tax is 9%");
  expect(i?.description).toContain("5% from January 1, 2027");
  expect(i?.description).toContain("6% from January 1, 2028");
  expect(i?.description).toContain("older Beaverton (4%) listing needs confirmation");
  const row = countyRows
    .find((x) => x.name === "Washington")
    ?.items.find((x) => "id" in x && x.id === "lodging-tax");
  expect(row && "description" in row ? row.description : undefined).toBe(i?.description);
  expect(localize(r, es).items.find((x) => x.id === i?.id)?.description).toBe(
    esMsgs["or-washington-lodging-sherwood-2027"]?.text,
  );
  expect(findCity("OR", "Sherwood", "Washington")).toBeUndefined();
  expect(
    evaluate({ ...base, city: "St Helens", county: "Columbia" }, { asOf }).items.some((x) =>
      x.title.includes("Columbia County lodging tax"),
    ),
  ).toBe(false);
});

it("keeps separately asserted out-of-state Oregon vendor tax and lodging roles independent", () => {
  const p = { ...base, state: "WA", city: "Seattle", county: "King", employeeCount: 0 } as BusinessProfile;
  const lodging = evaluate(
    { ...p, activities: ["or-transient-lodging-collector", "public-works"] },
    { asOf },
  );
  const vendor = evaluate({ ...p, activities: ["or-tax-qsbs-gain", "hotel"] }, { asOf });
  const both = evaluate(
    { ...p, activities: ["or-tax-qsbs-gain", "or-transient-lodging-collector"] },
    { asOf },
  );
  const or = (r: ReturnType<typeof evaluate>) =>
    r.items.filter((i) => i.jurisdiction === "state" && i.state === "OR");
  expect(or(lodging)).toHaveLength(8);
  expect(or(lodging).every(isState)).toBe(true);
  expect(or(vendor).map((i) => i.id)).toEqual(["state.duties:OR:or.tax-audit-qsbs"]);
  expect(or(both).filter(isState)).toHaveLength(8);
  expect(
    or(both)
      .filter((i) => !isState(i))
      .map((i) => i.id),
  ).toEqual(["state.duties:OR:or.tax-audit-qsbs"]);
});
