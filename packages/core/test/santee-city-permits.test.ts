import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "Santee",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  homeBased: false,
};
const list = (patch: Partial<BusinessProfile> = {}) =>
  evaluate({ ...profile, ...patch }, { asOf: "2026-12-19" });
const find = (title: string, patch: Partial<BusinessProfile> = {}) =>
  list(patch).items.find((i) => i.title === title);

it("gives Santee rental, processing and nonfixed license guidance", () => {
  const d = find("Obtain a Santee business license or tax certificate")?.description;
  expect(d).toContain("four or more units");
  expect(d).toContain("two weeks");
  expect(d).toContain("without fixed premises");
});
it("keeps city home occupation paperwork and county food licensing distinct", () => {
  expect(find("Prepare Santee’s home occupation documents", { homeBased: true })?.description).toContain(
    "property-owner authorization",
  );
  expect(
    find("Check Santee’s home food licensing route", { homeBased: true, activities: ["cottage-food"] })
      ?.description,
  ).toContain("separately to San Diego County");
  expect(
    find("Check Santee’s home food licensing route", { homeBased: true, activities: [] }),
  ).toBeUndefined();
});
it("gates sign, commercial alteration, and operational fire guidance", () => {
  expect(
    find("Check Santee’s permanent and temporary sign permits", { hasSignage: true })?.description,
  ).toContain("90-day");
  expect(
    find("Check Santee’s permanent and temporary sign permits", { hasSignage: true, homeBased: true }),
  ).toBeUndefined();
  expect(
    find("Confirm Santee’s tenant use before leasing", { activities: ["tenant-improvement"] })?.description,
  ).toContain("commercial alteration");
  expect(
    find("Check Santee’s fire operational permit", { activities: ["hazardous-material-storage"] })
      ?.description,
  ).toContain("during inspection");
});
it("separates sidewalk and vehicle rules and preserves translated text", () => {
  const sidewalk = "Get Santee’s sidewalk vendor credentials";
  const mobile = "Check Santee’s food truck vending rules";
  expect(find(sidewalk, { activities: ["sidewalk-vending"] })?.cost.amount).toBe(225);
  expect(find(sidewalk, { activities: ["food-truck"] })).toBeUndefined();
  const v = list({ activities: ["food-truck"] });
  const truck = v.items.find((i) => i.title === mobile);
  expect(truck?.description).toContain("other written authorization");
  expect(localize(v, es).items.find((i) => i.id === truck?.id)?.description).toContain(
    "autorización escrita",
  );
});

it("keeps Santee activity permits and license-specific renewals out of the dated calendar", () => {
  const { events, result } = buildCalendar(
    { ...profile, activities: ["food-truck", "sidewalk-vending"] },
    { from: "2026-12-19", to: "2027-12-18" },
  );
  const notDated = [
    "Renew a Santee business license by its listed expiration",
    "Get Santee’s sidewalk vendor credentials",
    "Check Santee’s food truck vending rules",
  ];
  expect(result.items.map((item) => item.title)).toEqual(expect.arrayContaining(notDated));
  expect(events.some((event) => notDated.includes(event.title))).toBe(false);
  const ics = toICS(events);
  expect(ics).toContain("BEGIN:VCALENDAR");
  expect(ics).not.toContain("Santee’s food truck vending rules");
});
