import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const la = { ...base, city: "La Mesa" };
const lg = { ...base, city: "Lemon Grove" };
const asOf = "2026-12-18";
const list = (profile: BusinessProfile) => evaluate(profile, { asOf });
const find = (profile: BusinessProfile, title: string) =>
  list(profile).items.find((item) => item.title === title);

it("shows the buyer's new La Mesa license and the in-city inspection after filing", () => {
  const result = list(la);
  const license = result.items.find((item) => item.title.startsWith("Obtain a La Mesa business"));
  expect(license?.description).toContain("change of owner");
  expect(license?.description).toContain("Heartland Fire inspection after filing");
  expect(localize(result, es).items.find((item) => item.id === license?.id)?.description).toContain(
    "no se transfiere",
  );
});

it("shows separate La Mesa tenant and grease routes for a restaurant, not generic services", () => {
  const permit = "Check La Mesa tenant improvement approval";
  const grease = "Check La Mesa’s grease discharge permit";
  expect(find({ ...la, naics: "722511" }, permit)?.description).toContain("even with no construction");
  expect(find({ ...la, naics: "722511" }, grease)?.description).toContain("unpackaged food");
  expect(find({ ...la, naics: "541611", activities: [] }, permit)).toBeUndefined();
  expect(find({ ...la, naics: "541611", activities: [] }, grease)).toBeUndefined();
});

it("keeps the two signage routes separate and reads the signage flag", () => {
  const laTitle = "Check La Mesa sign and building permits";
  const lgTitle = "Check Lemon Grove’s sign permit";
  expect(find({ ...la, hasSignage: true }, laTitle)?.description).toContain("permitted temporary signs");
  expect(find({ ...lg, hasSignage: true }, lgTitle)?.description).toContain("including temporary signs");
  expect(find({ ...lg, hasSignage: false }, lgTitle)).toBeUndefined();
  expect(find({ ...lg, hasSignage: true, inUnincorporatedArea: true }, lgTitle)).toBeUndefined();
});

it("uses the inspection card as the occupancy certificate and gates home activities", () => {
  const final = "Keep Lemon Grove’s final inspection card";
  const occupation = "Get a Lemon Grove home occupation permit";
  const rental = "Check Lemon Grove’s hosted rental permit";
  expect(find({ ...lg, activities: ["tenant-improvement"] }, final)?.description).toContain(
    "serves as the certificate of occupancy",
  );
  expect(find({ ...lg, homeBased: true }, occupation)?.description).toContain("20% of the home");
  const hosted = find({ ...lg, activities: ["home-sharing"] }, rental);
  expect(hosted?.description).toContain("30 days or less");
  expect(hosted?.description).toContain("renew both annually");
  expect(find({ ...lg, activities: ["hotel"] }, rental)).toBeUndefined();
});

it("requires a Lemon Grove reapplication without changing the annual tax date", () => {
  const title = "Obtain and renew a Lemon Grove business license";
  expect(find(lg, title)?.description).toContain("ownership or location changes");
  const calendar = buildCalendar(lg, { from: "2026-12-30", to: "2027-02-02" });
  const events = calendar.events.filter((event) => event.title === title);
  expect(events.map((event) => event.date)).toEqual(["2027-01-01"]);
  expect(toICS(events)).toContain("DTSTART;VALUE=DATE:20270101");
});
