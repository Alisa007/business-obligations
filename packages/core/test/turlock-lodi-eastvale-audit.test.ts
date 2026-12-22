import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile: BusinessProfile = {
  state: "CA",
  city: "Turlock",
  county: "Stanislaus",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const opts = { asOf: "2026-12-19" };
const turlock = (title: string, patch: Partial<BusinessProfile> = {}) =>
  evaluate({ ...profile, ...patch }, opts).items.find((x) => x.title === title);

it("keeps Turlock's different business license calendars distinct", () => {
  const title = "Review applicable local licenses and permits in Turlock";
  expect(turlock(title)?.description).toMatch(/July 1.*August 31.*January 1.*February 15.*do not renew/);
  expect(turlock(title)?.nextDue).toBeUndefined();
});

it("adds Turlock's case-specific sign, encroachment and public event permits", () => {
  const signs = "Check Turlock’s business sign permit";
  expect(turlock(signs)).toBeUndefined();
  expect(turlock(signs, { hasSignage: true })?.description).toContain("exempts some temporary signs");
  const row = "Check Turlock’s right-of-way work permit";
  expect(turlock(row, { activities: ["tenant-improvement"] })).toBeUndefined();
  expect(turlock(row, { activities: ["right-of-way-work"] })?.description).toContain("On-site grading");
  const event = "Apply for Turlock’s public special event permit";
  expect(turlock(event, { activities: ["event-organizer"] })?.description).toContain("city streets");
  expect(turlock(event, { activities: ["temporary-food-vendor"] })).toBeUndefined();
});

it("does not confuse itinerant sales with sidewalk vending or overstate the hotel reporting schedule", () => {
  const vendor = "Check Turlock’s itinerant vendor permit";
  expect(turlock(vendor, { activities: ["sidewalk-vending"] })).toBeUndefined();
  expect(turlock(vendor, { activities: ["itinerant-merchant"] })?.description).toContain("lasts one year");
  expect(turlock(vendor, { activities: ["itinerant-merchant"], inUnincorporatedArea: true })).toBeUndefined();
  const lodging = "File Turlock’s city hotel tax return and payment";
  expect(turlock(lodging, { activities: ["hotel"] })?.description).toMatch(/9%.*shorter assigned period/);
  expect(turlock(lodging, { activities: ["hotel"] })?.nextDue).toBeUndefined();
});

it("exports Lodi's ordinary renewal date and distinguishes registration from fee exemption", () => {
  const p: BusinessProfile = { ...profile, city: "Lodi", county: "San Joaquin" };
  const title = "Review applicable local licenses and permits in Lodi";
  const result = evaluate(p, opts);
  const item = result.items.find((x) => x.title === title);
  expect(item?.description).toMatch(/each fixed business location or mobile business separately/);
  expect(item?.cost?.note).toMatch(/3,000.*four residential units/);
  expect(localize(result, es).items.find((x) => x.id === item?.id)?.description).toContain(
    "cada local comercial fijo",
  );
  const events = buildCalendar(p, { from: "2026-12-19", to: "2027-02-01" }).events.filter(
    (x) => x.title === title,
  );
  expect(events.map((x) => x.date)).toEqual(["2027-01-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270101");
});

it("links to Eastvale's building permit service and distinguishes use changes from business changes", () => {
  const p: BusinessProfile = { ...profile, city: "Eastvale", county: "Riverside", buildingUse: "commercial" };
  const item = evaluate(p, opts).items.find((x) =>
    x.title.includes("Check Eastvale’s certificate of occupancy"),
  );
  expect(item?.description).toContain("not for a change of business alone");
  expect(item?.url).toContain(
    "https://aca-prod.accela.com/EASTVALE/Cap/CapHome.aspx?IsToShowInspection=yes&module=Permits&TabName=Permits",
  );
});
