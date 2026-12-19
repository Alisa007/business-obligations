import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  city: "Poway",
  county: "San Diego",
  state: "CA",
  isFormed: true,
  entityType: "llc",
  homeBased: false,
  inUnincorporatedArea: false,
};
const asOf = "2026-12-19";
const evaluateFor = (patch: Partial<BusinessProfile> = {}) => evaluate({ ...base, ...patch }, { asOf });
const find = (title: string, patch: Partial<BusinessProfile> = {}) =>
  evaluateFor(patch).items.find((item) => item.title === title);

it("shows current fees, certificate availability and the actual new-certificate path", () => {
  const certificate = find("Check the Poway business license rules");
  expect(certificate?.cost.note).toContain("$363 in Poway or $309 outside Poway");
  expect(certificate?.description).toContain("immediately available");
  expect(find("Renew the Poway business certificate through city online services")?.description).toContain(
    "the new term is at most 24 months",
  );
});

it("shows the home permit fees with no invented due date", () => {
  const title = "Obtain and renew a Poway home occupation permit";
  const profile = { ...base, homeBased: true };
  expect(find(title, profile)?.cost.amount).toBe(163);
  expect(find(title, profile)?.cost.note).toContain("$39");
  expect(
    buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some(
      (event) => event.title === title,
    ),
  ).toBe(false);
});

it("separates fire inspection, signage and tenant review from general registration", () => {
  expect(find("Check the Poway fire prevention rules")?.description).toContain(
    "after the new Business Certificate",
  );
  expect(find("Check Poway’s sign permits", { hasSignage: true })?.description).toContain("75 days");
  expect(find("Check Poway’s sign permits", { hasSignage: false })).toBeUndefined();
  expect(
    find("Check Poway tenant improvement review", { activities: ["tenant-improvement"] })?.description,
  ).toContain("change of use");
  expect(
    find("Check Poway’s sign permits", { hasSignage: true, inUnincorporatedArea: true }),
  ).toBeUndefined();
});

it("keeps the food truck vendor credential, event organizer permit and sewer program separate", () => {
  const booking = "Check Poway’s temporary use permit for events";
  const vendor = "Check Poway’s food truck license and staff cards";
  const result = evaluateFor({ activities: ["food-truck"] });
  const item = result.items.find((entry) => entry.title === vendor);
  expect(item?.description).toContain("a card per worker");
  expect(item?.description).toContain("City park events use a business certificate and insurance");
  expect(item?.cost.note).toContain("$257 new or $203");
  expect(localize(result, es).items.find((entry) => entry.id === item?.id)?.description).toContain(
    "tarjeta por trabajador",
  );
  expect(find(booking, { activities: ["food-event-organizer"] })?.description).toContain("15 days");
  expect(find(booking, { activities: ["food-truck"] })).toBeUndefined();
  expect(
    find("Check Poway’s food wastewater discharge permit", { industry: "restaurant" })?.description,
  ).toContain("separate from County food health approval");
  expect(find("Check Poway’s food wastewater discharge permit", { foodService: false })).toBeUndefined();
});
