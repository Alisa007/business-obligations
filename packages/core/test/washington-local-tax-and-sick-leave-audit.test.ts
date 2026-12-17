import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-17";
const window = { from: asOf, to: "2027-12-31" };
const title = "Get or renew your city business license";
const profile = (city: string, county: string): BusinessProfile => ({
  state: "WA",
  city,
  county,
  entityType: "llc",
});
const cases = [
  ["Issaquah", "King", "issaquah", /\$60.*\$50.*no city fee.*Klahanie and Mirrormont/],
  ["Longview", "Cowlitz", "longview", /nonprofit.*\$50.*\$4,000.*no general endorsement/],
  ["Mount Vernon", "Skagit", "mount-vernon", /\$50.*\$4,000.*no city fee/],
  ["Pullman", "Whitman", "pullman", /\$15.*\$4,000.*no general endorsement.*rental/],
  ["Lake Stevens", "Snohomish", "lake-stevens", /\$126.*\$26.*\$95.*\$26/],
  [
    "Federal Way",
    "King",
    "federal-way",
    /\$81.*10 local employees.*\$51.*checklist at application and renewal/,
  ],
  ["Burien", "King", "burien", /\$180.*\$350.*part-time.*\$70.*rental complexes/],
  ["Gig Harbor", "Pierce", "gig-harbor", /\$60.*200 square feet.*\$120.*directly to the city/],
] as const;

it.each(cases)(
  "keeps %s licensing locally sourced and out of dated exports",
  (city, county, slug, details) => {
    const p = profile(city, county);
    const r = evaluate(p, { asOf });
    const row = r.items.find((i) => i.title === title);
    expect(row?.url).toEqual([`https://dor.wa.gov/manage-business/city-endorsements/${slug}`]);
    expect(row?.description).toMatch(details);
    expect(row?.nextDue).toBeUndefined();
    expect(r.items.some((i) => i.ruleId === "local.business-license")).toBe(false);
    expect(planLaunch(p, { startDate: asOf }).steps.some((s) => s.item.title === title)).toBe(true);
    expect(buildCalendar(p, window).events.some((i) => i.title === title)).toBe(false);
    expect(localize(r, es).items.some((i) => i.title === "Obtenga o renueve su licencia municipal")).toBe(
      true,
    );
    expect(
      evaluate({ ...p, inUnincorporatedArea: true }, { asOf }).items.some((i) => i.title === title),
    ).toBe(false);
  },
);

it("keeps Bellingham's city return separate from state tax and does not guess filing frequency", () => {
  const p = profile("Bellingham", "Whatcom");
  const r = evaluate(p, { asOf });
  const itemTitle = "File Bellingham B&O tax returns";
  const row = r.items.find((i) => i.title === itemTitle);
  expect(row).toMatchObject({
    jurisdiction: "city",
    url: ["https://cob.org/services/business/business-occupation-tax"],
    description: expect.stringMatching(
      /even if no tax is due.*monthly or quarterly.*April 15.*\$5,000.*\$20,000/i,
    ),
  });
  expect(row?.nextDue).toBeUndefined();
  expect(buildCalendar(p, window).events.some((i) => i.title === itemTitle)).toBe(false);
  expect(
    localize(r, es).items.some(
      (i) =>
        i.title === "Presente las declaraciones B&O de Bellingham" && i.description.includes("15 de abril"),
    ),
  ).toBe(true);
});

it("includes protected immigration proceedings in the existing Washington sick leave card", () => {
  const p = { ...profile("Federal Way", "King"), employeeCount: 1 };
  const r = evaluate(p, { asOf });
  const rows = r.items.filter((i) => i.ruleId === "state.paid-sick-leave" && i.state === "WA");
  expect(rows).toHaveLength(1);
  expect(rows[0]?.description).toMatch(
    /one hour.*40 hours.*judicial or administrative immigration proceeding.*family.*three consecutive scheduled workdays.*without immigration-status details/,
  );
  expect(localize(r, es).items.find((i) => i.ruleId === "state.paid-sick-leave")?.description).toContain(
    "proceso migratorio",
  );
  expect(
    evaluate({ ...p, employeeCount: 0 }, { asOf }).items.some((i) => i.ruleId === "state.paid-sick-leave"),
  ).toBe(false);
});
