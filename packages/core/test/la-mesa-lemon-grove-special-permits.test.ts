import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  entityType: "llc",
  inUnincorporatedArea: false,
};
const la = { ...base, city: "La Mesa" };
const lg = { ...base, city: "Lemon Grove" };
const asOf = "2026-12-19";
const list = (profile: BusinessProfile) => evaluate(profile, { asOf });
const find = (profile: BusinessProfile, title: string) =>
  list(profile).items.find((item) => item.title === title);
const laTobacco = "Get a La Mesa tobacco retail license";
const lgTobacco = "Get a Lemon Grove tobacco retail license";
const laTax = "Check La Mesa’s cannabis tax form";
const lgTax = "File Lemon Grove’s cannabis business tax statement";

it("keeps existing La Mesa license terms anchored to projected opening, not entity formation", () => {
  expect(find(la, "Renew a La Mesa business license at the end of its term")?.description).toContain(
    "projected business start date",
  );
});

it("keeps tobacco licenses separate by city and does not assume generic retail stocks tobacco", () => {
  expect(find({ ...la, activities: ["tobacco-retail"] }, laTobacco)?.description).toContain(
    "30 days before expiration",
  );
  expect(find({ ...lg, activities: ["tobacco-retail"] }, lgTobacco)?.description).toContain(
    "30 to 60 days before expiration",
  );
  expect(find({ ...la, naics: "445120", activities: [] }, laTobacco)).toBeUndefined();
  expect(
    find({ ...lg, activities: ["tobacco-retail"], inUnincorporatedArea: true }, lgTobacco),
  ).toBeUndefined();
});

it("routes La Mesa residential solicitors and food service to distinct city approvals", () => {
  expect(
    find({ ...la, activities: ["door-to-door-sales"] }, "Get a La Mesa solicitor license")?.description,
  ).toContain("Police Live Scan");
  expect(find({ ...la, naics: "722511" }, "Check La Mesa’s outdoor dining permits")?.description).toContain(
    "On private property",
  );
  expect(find({ ...la, activities: [] }, "Get a La Mesa solicitor license")).toBeUndefined();
});

it("keeps cannabis land use and taxes separate and preserves their city-specific triggers", () => {
  const laBusiness = { ...la, industry: "cannabis", cannabisActivity: "retail" } as const;
  const lgBusiness = { ...lg, industry: "cannabis", cannabisActivity: "retail" } as const;
  expect(find(laBusiness, "Check La Mesa’s cannabis business approval")?.description).toContain(
    "Measure U retail site",
  );
  expect(find(laBusiness, laTax)?.description).toContain("4% of gross receipts");
  const results = list(lgBusiness);
  const item = results.items.find((entry) => entry.title === lgTax);
  expect(item?.description).toContain("next day City Hall is open");
  expect(localize(results, es).items.find((entry) => entry.id === item?.id)?.description).toContain(
    "5% de ingresos brutos",
  );
  expect(find({ ...lg, activities: [] }, lgTax)).toBeUndefined();
  const events = buildCalendar(lgBusiness, { from: "2027-01-01", to: "2027-02-28" }).events.filter(
    (entry) => entry.title === lgTax,
  );
  expect(events).toEqual([]);
});

it("distinguishes temporary commercial uses from events on municipal property", () => {
  const temp = "Check Lemon Grove’s temporary use permit";
  const event = "Check Lemon Grove’s community event permit";
  expect(find({ ...lg, activities: ["special-event"] }, temp)?.description).toContain("More than two events");
  expect(find({ ...lg, activities: ["public-event"] }, event)?.description).toContain("city property");
  expect(find({ ...lg, activities: [] }, event)).toBeUndefined();
});
