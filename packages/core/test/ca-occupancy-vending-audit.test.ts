import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const opts = { asOf: "2026-12-19" };
const profile = (city: string, county: string, patch: Partial<BusinessProfile> = {}): BusinessProfile => ({
  state: "CA",
  city,
  county,
  entityType: "llc",
  isFormed: true,
  homeBased: false,
  inUnincorporatedArea: false,
  ...patch,
});
const item = (p: BusinessProfile, title: string) => evaluate(p, opts).items.find((x) => x.title === title);

it("separates Laguna Niguel occupancy from home occupation and general licensing", () => {
  const title = "Get a Laguna Niguel certificate of occupancy";
  const home = "Apply for the Laguna Niguel home occupation permit";
  const p = profile("Laguna Niguel", "Orange");
  const r = evaluate(p, opts);
  expect(item(p, title)?.description).toContain("name, ownership, type or operation");
  expect(
    r.items.some((x) => x.title === "Review applicable local licenses and permits in Laguna Niguel"),
  ).toBe(false);
  expect(item(p, home)).toBeUndefined();
  expect(item({ ...p, homeBased: true }, home)?.url).toEqual(
    expect.arrayContaining([expect.stringContaining("Home-Occupation-Permit")]),
  );
  expect(item({ ...p, homeBased: true }, title)).toBeUndefined();
  expect(
    localize(r, es).items.some((x) => x.title === "Obtenga el certificado de ocupación de Laguna Niguel"),
  ).toBe(true);
});
it("does not require a home permit or commercial certificate for an RSM home business", () => {
  const p = profile("Rancho Santa Margarita", "Orange", { homeBased: true });
  expect(item(p, "Get a Rancho Santa Margarita certificate of use and occupancy")).toBeUndefined();
  expect(item(p, "Follow Rancho Santa Margarita’s home business standards")?.description).toContain(
    "Registration is optional",
  );
  expect(
    item({ ...p, homeBased: false }, "Get a Rancho Santa Margarita certificate of use and occupancy")
      ?.description,
  ).toContain("Business Park");
});
it("applies Fountain Valley's separate Planning permit to a residence only", () => {
  const p = profile("Fountain Valley", "Orange");
  const title = "Obtain Fountain Valley’s home occupation permit";
  expect(item(p, title)).toBeUndefined();
  expect(item({ ...p, homeBased: true }, title)?.description).toContain("separate home occupation permit");
});
it("gives La Mirada sidewalk vendors the city packet and a distinct license, without guessing an annual date", () => {
  const title = "Obtain La Mirada’s sidewalk vending permit";
  const p = profile("La Mirada", "Los Angeles");
  expect(item(p, title)).toBeUndefined();
  const vendor = item({ ...p, activities: ["sidewalk-vending"] }, title);
  expect(vendor?.description).toMatch(/out-of-city application.*both annually/);
  expect(vendor?.nextDue).toBeUndefined();
});
it("applies Hollister’s zoning, home and mobile food pathways to different profiles", () => {
  const p = profile("Hollister", "San Benito");
  const zoning = "Get Hollister’s commercial zoning approval";
  const home = "Obtain Hollister’s Planning permit for a business based at home";
  const truck = "Apply for Hollister’s mobile food truck permit";
  expect(item(p, zoning)?.description).toContain("separate city business license application");
  expect(item({ ...p, homeBased: true }, zoning)).toBeUndefined();
  expect(item({ ...p, homeBased: true }, home)?.description).toContain(
    "before obtaining the city business license",
  );
  expect(item({ ...p, activities: ["sidewalk-vending"] }, truck)).toBeUndefined();
  const mobile = item({ ...p, activities: ["food-truck"] }, truck);
  expect(mobile?.description).toContain("one year from approval");
  expect(mobile?.nextDue).toBeUndefined();
});
it("models Santa Monica’s current penalty and keeps the renewal calendar at July 1", () => {
  const p = profile("Santa Monica", "Los Angeles");
  const title = "Review applicable local licenses and permits in Santa Monica";
  expect(item(p, title)?.penalty?.note).toMatch(/20%.*10%.*50%/);
  const events = buildCalendar(p, { from: "2027-06-30", to: "2027-09-02" }).events.filter(
    (x) => x.title === title,
  );
  expect(events.map((e) => e.date)).toEqual(["2027-07-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270701");
});
