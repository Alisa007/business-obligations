import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const cases = [
  ["Brisbane", "San Mateo", "January 31", "01-31"],
  ["Colma", "San Mateo", "5 p.m. on January 31", "01-01"],
  ["El Cerrito", "Contra Costa", "July 31, 2026", "07-01"],
  ["Hercules", "Contra Costa", "may pay quarterly", "01-01"],
  ["San Carlos", "San Mateo", "anniversary of issuance", ""],
  ["San Juan Capistrano", "Orange", "payment by January 31", "01-01"],
  ["Millbrae", "San Mateo", "August 15", ""],
  ["Pinole", "Contra Costa", "Certificate of Compliance", ""],
] as const;

const asOf = "2026-12-11";
const lookup = (profile: BusinessProfile) =>
  evaluate(profile, { asOf }).items.find(
    (i) =>
      i.ruleId === "local.seeded-city" &&
      i.obligationType === "business_license" &&
      (i.provenance.checkedOn ?? "") >= asOf &&
      // El Cerrito also lists a first-time registration
      !i.description.includes("not the renewal form"),
  );

describe("California city license payment deadlines", () => {
  it.each(cases)("does not apply the %s renewal in an unincorporated area", (city, county, detail, date) => {
    const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
    const item = lookup(profile);
    expect(item?.description).toContain(detail);
    expect(lookup({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
    const dates = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
      (event) => event.title === item?.title,
    );
    expect(dates.map((event) => event.date)).toEqual(date ? [`2027-${date}`] : []);
  });
});
