import { buildCalendar, evaluate, findCity, localize, planLaunch, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import cityRows from "../data/cities/OR.json";
import registry from "../data/sources/OR.json";
import enLocal from "../src/locales/en/messages/local.json";
import esLocal from "../src/locales/es/messages/local.json";
import { expect, it } from "vitest";
const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  isFormed: true,
  employeeCount: 1,
  inUnincorporatedArea: false,
};
const asOf = "2027-01-02";
const parking = "portland-private-parking-penalty-operator";
const dealer = "portland-regulated-secondhand-dealer";
const rows = cityRows
  .find((p) => p.name === "Portland")!
  .items.filter((i) => "id" in i && i.id?.startsWith("regulatory-audit-"));
const titles = new Set(rows.flatMap((x) => ("title" in x && typeof x.title === "string" ? [x.title] : [])));
const changed = (i: { title: string }) => titles.has(i.title);
const found = (p: BusinessProfile) => evaluate(p, { asOf }).items.filter(changed);
const en = enLocal as Record<string, string>,
  esMsgs = esLocal as Record<string, { text: string; of: string }>,
  sources = registry as Record<string, string>;
it("adds exactly ten to an existing city seed, retaining its baseline income tax", () => {
  expect(rows).toHaveLength(10);
  expect(
    findCity("OR", "Portland", "Multnomah")?.items.some((i) => i.id.endsWith("business-income-taxes")),
  ).toBe(true);
  expect(
    evaluate(base, { asOf }).items.some(
      (i) => i.title === "File Portland and Multnomah County business income taxes where applicable",
    ),
  ).toBe(true);
  expect(found({ ...base, activities: [parking, dealer] })).toHaveLength(10);
});
it.each(rows)("checks exact source, prompt, and Spanish for $id", (row) => {
  if (!("id" in row) || !row.id || !("title" in row) || typeof row.title !== "string") {
    throw new Error("Missing Portland audit row");
  }
  const p = { ...base, activities: [parking, dealer] },
    r = evaluate(p, { asOf }),
    l = localize(r, es);
  const i = r.items.find((x) => x.title === row.title),
    si = l.items.find((x) => x.id === i?.id);
  const k = "or-portland-regulatory-2027-" + row.id.replace("regulatory-audit-", "");
  expect(i?.title).toBe(en[k + "-title"]);
  expect(i?.description).toBe(en[k + "-description"]);
  expect(si?.title).toBe(esMsgs[k + "-title"]?.text);
  expect(si?.description).toBe(esMsgs[k + "-description"]?.text);
  expect(i?.url).toEqual(row.sources.map((s) => sources[s]));
  expect(si?.url).toEqual(i?.url);
  expect(i?.jurisdiction).toBe("city");
  expect(i?.kind).toBe("prompt");
  expect(i?.verificationLevel).toBe("requirement");
  expect(i?.frequency).toBe("ongoing");
  expect(i?.nextDue).toBeUndefined();
});
it.each([
  ["paid-parking-lot-operation", 1],
  [parking, 5],
  [dealer, 5],
  ["secondhand-dealer", 5],
  ["secondhand-handheld-electronics", 5],
  ["pawnbroker", 5],
  ["retail", 0],
] as const)("scopes role %s to %s cards", (role, count) => {
  expect(found({ ...base, activities: [role] })).toHaveLength(count);
});
it.each([
  ["812930", 1],
  ["459510", 1],
  ["453310", 1],
  ["522298", 0],
  ["541511", 0],
  ["445110", 0],
])("NAICS %s gets conditional applicability only", (naics, count) => {
  expect(found({ ...base, naics })).toHaveLength(count);
});
it.each(["Multnomah", "Washington County", "Clackamas"])(
  "covers exact incorporated Portland within %s",
  (county) => {
    expect(found({ ...base, county, activities: [parking, dealer] })).toHaveLength(10);
  },
);
it.each<BusinessProfile>([
  { ...base, county: "Lane", activities: [parking, dealer] },
  { ...base, inUnincorporatedArea: true, activities: [parking, dealer] },
  { ...base, city: "Gresham", activities: [parking, dealer] },
  { ...base, city: "Maywood Park", activities: [parking, dealer] },
  { ...base, city: "Beaverton", county: "Washington", activities: [parking, dealer] },
  { ...base, city: "Vancouver", county: "Clark", state: "WA", activities: [parking, dealer] },
])("does not leak municipal obligations outside exact city %#", (p) => expect(found(p)).toHaveLength(0));
it("uses confirmed fee, timing and scope differences without guessing calendar dates", () => {
  const p = { ...base, activities: [parking, dealer] },
    r = found(p);
  const get = (piece: string) => r.find((i) => i.title.includes(piece))?.description;
  expect(get("operator registration")).toContain("one-time nonrefundable operator application is $400");
  expect(get("each Portland private parking facility")).toContain("annual $400 per facility");
  expect(get("each Portland private parking facility")).toContain(
    "end of the issuance month in the following year",
  );
  expect(get("penalty complaints")).toContain("five minutes AFTER the notice was issued");
  expect(get("dealer permit and renewal")).toContain("annual renewal $450 per location");
  expect(get("dealer permit and renewal")).toContain("under 14 days");
  expect(get("dealer permit and renewal")).toContain("72 consecutive hours");
  expect(get("principals and employees")).toContain("$25 per check");
  expect(get("regulated secondhand acquisitions")).toContain("fewer than 25");
  expect(get("holding period")).toContain("30 full days");
  const cal = buildCalendar(p, { from: asOf, to: "2027-12-31" });
  expect(cal.events.filter(changed)).toHaveLength(0);
  const ics = toICS(cal.events);
  for (const title of titles) {
    expect(ics).not.toContain(title);
  }
  expect(planLaunch(p, { startDate: asOf }).result.items.filter(changed)).toHaveLength(10);
});
