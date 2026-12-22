import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-21";
const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "San Diego",
  entityType: "llc",
  isFormed: true,
};
const cases = [
  ["Check the establishment license for a California salon or barbershop", "", "812112", "$50", "$50"],
  [
    "Check your individual license when renting a salon booth",
    "salon-booth-renter",
    "812112",
    "valid practitioner license",
    "licencia profesional vigente",
  ],
  [
    "Apply again when a California salon changes owners or location",
    "salon-establishment-change",
    "",
    "different suite",
    "cambia de oficina",
  ],
  [
    "Check the separate entrance and local approvals for a California home salon",
    "home-salon",
    "",
    "direct entrance",
    "entrada directa",
  ],
  [
    "License a California mobile salon unit and verify its service area",
    "mobile-salon-unit",
    "",
    "within 50 miles",
    "50 millas",
  ],
  [
    "Check California’s Personal Service Permit for appointments outside a salon",
    "salon-personal-service-permit",
    "",
    "$1 million",
    "$1 millón",
  ],
  [
    "Give the off-site service notice and keep signed receipts for five years",
    "salon-personal-service-permit",
    "",
    "five years",
    "cinco años",
  ],
  [
    "Renew the California salon license or off-site permit by its printed expiration",
    "salon-establishment-owner",
    "",
    "two-year",
    "dos años",
  ],
  [
    "Display current California salon and practitioner licenses",
    "salon-establishment-owner",
    "",
    "reception area",
    "recepción",
  ],
  [
    "Keep a California pedicure equipment-cleaning log",
    "salon-pedicure-equipment",
    "",
    "person’s initials",
    "iniciales",
  ],
] as const;
const title = (i: number) => cases[i]?.[0];
function plan(activity?: string, additions: Partial<BusinessProfile> = {}) {
  return evaluate({ ...base, activities: activity ? [activity] : [], ...additions }, { asOf: date });
}
it.each(cases)("%s", (name, activity, naics, english, spanish) => {
  const p = { ...base, ...(naics ? { naics } : {}), activities: activity ? [activity] : [] };
  const result = evaluate(p, { asOf: date });
  const item = result.items.find((i) => i.title === name);
  expect(item?.jurisdiction).toBe("state");
  expect(item?.description).toContain(english);
  expect(item?.url?.some((url) => new URL(url).hostname === "barbercosmo.ca.gov")).toBe(true);
  expect(localize(result, es).items.find((i) => i.id === item?.id)?.description).toContain(spanish);
  expect(buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((e) => e.title === name)).toBe(false);
});
it("keeps booth renters separate from establishment owners even on the same NAICS code", () => {
  const rental = plan("salon-booth-renter", { naics: "812112" }).items;
  expect(rental.some((i) => i.title === title(1))).toBe(true);
  expect(rental.some((i) => i.title === title(0) || i.title === title(7))).toBe(false);
  const owner = plan(undefined, { activities: ["salon-booth-renter", "salon-establishment-owner"] }).items;
  expect(owner.some((i) => i.title === title(0))).toBe(true);
});
it("distinguishes the mobile vehicle license from appointments at other premises", () => {
  const mobile = plan("mobile-salon-unit", { naics: "812111" }).items;
  const appointment = plan("salon-personal-service-permit", { naics: "812111" }).items;
  expect(mobile.some((i) => i.title === title(4))).toBe(true);
  expect(mobile.some((i) => i.title === title(0) || i.title === title(5))).toBe(false);
  expect(appointment.some((i) => i.title === title(5))).toBe(true);
  expect(appointment.some((i) => i.title === title(0) || i.title === title(4))).toBe(false);
});
it("uses a home-based salon industry and does not assume pedicure equipment from a nail-salon code", () => {
  const nail = plan(undefined, { naics: "812113", homeBased: true }).items;
  expect(nail.some((i) => i.title === title(3))).toBe(true);
  expect(nail.some((i) => i.title === title(9))).toBe(false);
  expect(plan(undefined, { naics: "541511", homeBased: true }).items.some((i) => i.title === title(3))).toBe(
    false,
  );
});
it("does not apply to an Oregon salon", () => {
  const other = plan("salon-establishment-owner", {
    state: "OR",
    county: "Marion",
    city: "Salem",
    naics: "812112",
  }).items;
  expect(other.some((i) => cases.some(([name]) => name === i.title))).toBe(false);
});
