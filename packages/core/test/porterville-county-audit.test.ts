import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const profile = (county: string, city: string, patch: Partial<BusinessProfile> = {}): BusinessProfile => ({
  state: "CA",
  county,
  city,
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
  ...patch,
});
const p = (patch: Partial<BusinessProfile> = {}) => profile("Tulare", "Porterville", patch);
const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-19" });
const item = (p: BusinessProfile, title: string) => plan(p).items.find((x) => x.title === title);
it.each([
  ["Glenn", "Willows", /project zoning with Glenn County Planning/],
  ["Lassen", "Susanville", /electrical, mechanical, plumbing or roofing/],
] as const)("routes %s county building permits away from incorporated addresses", (county, city, detail) => {
  const en = plan(profile(county, city, { inUnincorporatedArea: true }));
  const x = en.items.find((x) => detail.test(x.description ?? ""));
  expect(x?.url?.length).toBeGreaterThan(0);
  if (county === "Lassen") {
    expect(x?.url).toContain("https://www.lassencounty.gov/337/Applications-Process-Forms");
  }
  expect(plan(profile(county, city)).items.find((x) => detail.test(x.description ?? ""))).toBeUndefined();
  expect(localize(en, es).items.find((i) => i.id === x?.id)?.description).not.toBe(x?.description);
});
it("does not assign all of Plumas County to one fire district", () => {
  const x = plan(profile("Plumas", "Quincy", { inUnincorporatedArea: true })).items.find((x) =>
    x.description?.includes("Plumas County fire district map"),
  );
  expect(x?.authority).toBe("Fire authority serving the project address");
  expect(x?.url).toContain("https://plumascounty.us/2126/Plumas-County-Fire-Districts");
});
it("distinguishes Porterville commercial occupancy from home permits", () => {
  const title = "Check Porterville’s certificate of occupancy";
  expect(item(p(), title)?.description).toMatch(/Planning.*Building.*before opening/);
  expect(item(p({ homeBased: true }), title)).toBeUndefined();
  expect(item(p({ inUnincorporatedArea: true }), title)).toBeUndefined();
});
it.each([
  ["Check Porterville’s sign permit", { hasSignage: true }, /nonexempt sign/],
  [
    "Check Porterville’s public right-of-way agreement",
    { activities: ["right-of-way-work"] },
    /City Council encroachment agreement/,
  ],
  [
    "Check Porterville’s sidewalk vending permit",
    { activities: ["sidewalk-vending"] },
    /Tulare County mobile food/,
  ],
  [
    "Check Porterville’s temporary outdoor sale approval",
    { activities: ["event-organizer"] },
    /separate limits from seasonal sales/,
  ],
] satisfies [string, Partial<BusinessProfile>, RegExp][])(
  "keeps %s conditional on its own activity",
  (title, opts, detail) => {
    expect(item(p(), title)).toBeUndefined();
    expect(item(p(opts), title)?.description).toMatch(detail);
  },
);
it("keeps Porterville lodging registration, quarterly filing and late charges distinct", () => {
  const input = p({ activities: ["hotel"] });
  const registration = item(input, "Register for Porterville lodging tax");
  const filing = item(input, "File Porterville’s quarterly hotel and motel lodging tax return");
  expect(registration?.description).toMatch(/within 30 days.*Collect the tax from the start/);
  expect(filing?.penalty).toMatchObject({ basis: "percent", rate: 10 });
  expect(filing?.penalty?.note).toMatch(/another 10%.*30 days.*0.5%.*25%/);
  const exportDates = buildCalendar(input, { from: "2027-01-01", to: "2027-12-31" }).events;
  expect(exportDates.some((e) => e.title === registration?.title || e.title === filing?.title)).toBe(false);
  expect(item(p(), "Register for Porterville lodging tax")).toBeUndefined();
});
