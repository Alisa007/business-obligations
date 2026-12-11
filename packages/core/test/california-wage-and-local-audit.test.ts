import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  entityType: "llc",
  city: "Berkeley",
  county: "Alameda",
  state: "CA",
  zip: "94704",
  employeeCount: 4,
};
const options = { asOf: "2026-12-09" };
const inspect = (extra: Partial<BusinessProfile> = {}) => evaluate({ ...base, ...extra }, options);
const paloAlto = { city: "Palo Alto", county: "Santa Clara", zip: "94301" };

describe("California workforce rules", () => {
  it("spells out California sick leave but leaves other states and solo operators alone", () => {
    const stateLeave = (extra?: Partial<BusinessProfile>) =>
      inspect(extra).items.find((i) => i.ruleId === "state.paid-sick-leave");
    expect(stateLeave()?.description).toContain("40 hours or five days");
    expect(stateLeave()?.description).toContain("whichever is greater");
    expect(stateLeave()?.description).toContain("90th day");
    expect(stateLeave()?.url).toEqual(["https://www.dir.ca.gov/dlse/paid_sick_leave.htm"]);
    expect(stateLeave({ employeeCount: 0 })).toBeUndefined();
    expect(
      stateLeave({ state: "CO", city: "Denver", county: "Denver", zip: "80202" })?.description,
    ).not.toContain("40 hours");
  });

  it("uses the actual California new and rehired employee form without inventing a calendar date", () => {
    const step = inspect().items.find((i) => i.formId === "DE 34");
    expect(step).toMatchObject({ frequency: "per_event", url: ["https://edd.ca.gov/new_hire_reporting"] });
    expect(step?.description).toMatch(/20 calendar days.*first day.*at least 60 consecutive days/);
    expect(step?.nextDue).toBeUndefined();
    expect(
      inspect({ state: "TX", city: "Austin", county: "Travis", zip: "78701" }).items.some(
        (i) => i.formId === "DE 34",
      ),
    ).toBe(false);
  });

  it("prompts California restaurant and clinic employers separately and does not assume coverage", () => {
    const wages = (extra?: Partial<BusinessProfile>) =>
      inspect(extra).items.filter((i) => i.ruleId === "state.california-industry-wage-checks");
    expect(wages({ industry: "restaurant" })).toHaveLength(1);
    expect(wages({ industry: "restaurant" })[0]).toMatchObject({ kind: "prompt", frequency: "ongoing" });
    expect(wages({ industry: "restaurant" })[0]?.description).toContain("60 establishments");
    expect(wages({ naics: "621111" })[0]?.description).toContain("facility category and effective date");
    expect(wages({ activities: ["healthcare-facility-services"] })[0]?.description).toContain(
      "contractor employees",
    );
    expect(wages({ industry: "restaurant", employeeCount: 0 })).toEqual([]);
    expect(wages({ industry: "retail" })).toEqual([]);
    expect(
      wages({
        state: "TX",
        city: "Austin",
        county: "Travis",
        zip: "78701",
        industry: "restaurant",
        multistate: [{ state: "CA", employeeCount: 2 }],
      })[0]?.state,
    ).toBe("CA");
  });
});

describe("California local rules", () => {
  it.each([
    ["Los Angeles", "Los Angeles", "90012", "48 hours"],
    ["San Diego", "San Diego", "92101", "carry over"],
    ["Berkeley", "Alameda", "94704", "25 employees"],
    ["Santa Monica", "Los Angeles", "90401", "72-hour"],
  ])("checks local sick leave in %s only alongside the statewide rule", (city, county, zip, detail) => {
    const items = inspect({ city, county, zip }).items;
    const prompt = items.find((i) => i.jurisdiction === "city" && i.title.includes("paid sick leave"));
    expect(prompt?.kind).toBe("prompt");
    expect(prompt?.description).toContain(detail);
    expect(items.some((i) => i.ruleId === "state.paid-sick-leave")).toBe(true);
    expect(
      inspect({ city, county, zip, employeeCount: 0 }).items.some(
        (i) => i.jurisdiction === "city" && i.title.includes("paid sick leave"),
      ),
    ).toBe(false);
  });

  it("separates Berkeley workweek obligations from San Francisco health spending", () => {
    const berkeley = inspect().items;
    expect(berkeley.find((i) => i.title.includes("Fair Workweek"))?.description).toContain("14 days");
    expect(berkeley.some((i) => i.title.includes("Health Care Security Ordinance"))).toBe(false);
    const sf = inspect({ city: "San Francisco", county: "San Francisco", zip: "94102" }).items;
    expect(sf.find((i) => i.title.includes("Health Care Security Ordinance"))).toMatchObject({
      kind: "prompt",
    });
    expect(sf.find((i) => i.title.includes("Health Care Security Ordinance"))?.description).toContain(
      "50 for nonprofits",
    );
    expect(sf.some((i) => i.title.includes("Fair Workweek"))).toBe(false);
  });

  it("shows zoning, annual registry and quarterly tax as separate Palo Alto checks", () => {
    const domestic = inspect({ ...paloAlto, homeBased: true }).items;
    const zoning = domestic.find((i) => i.ruleId === "local.home-occupation");
    expect(zoning?.kind).toBe("prompt");
    expect(zoning?.description).toContain("without a separate home occupation permit");
    expect(domestic.find((i) => i.title.includes("home business registry exemption"))?.cost).toMatchObject({
      basis: "none",
      amount: 0,
    });
    expect(domestic.some((i) => i.title.includes("whether to obtain a Palo Alto Business Registry"))).toBe(
      false,
    );
    const fixedSite = inspect({ ...paloAlto, homeBased: false }).items;
    expect(fixedSite.find((i) => i.title.startsWith("Register for a Palo Alto"))?.deadline).toContain(
      "30 days",
    );
    expect(fixedSite.find((i) => i.title.startsWith("Renew the Palo Alto"))).toMatchObject({
      frequency: "annual",
      deadline: "March 31",
      cost: { amount: 54 },
    });
    const tax = fixedSite.find((i) => i.title.includes("quarterly square-footage business tax"));
    expect(tax?.kind).toBe("prompt");
    expect(tax?.description).toMatch(/10,000 square feet or less.*first day after each quarter ends/);
    expect(tax?.deadline).toContain("First day of the following quarter");
    expect(tax?.nextDue).toBeUndefined();
    expect(inspect({ city: "East Palo Alto", county: "San Mateo", zip: "94303" }).items).not.toContainEqual(
      tax,
    );
  });

  it("does not assign prompts or relative hire dates a false ICS date", () => {
    const { events } = buildCalendar(
      { ...base, ...paloAlto, industry: "restaurant", homeBased: true },
      { from: "2027-01-01", to: "2027-12-31" },
    );
    expect(events.length).toBeGreaterThan(0);
    const ics = toICS(events);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).not.toMatch(/DE 34|fast-food minimum wage|registry exemption|square-footage business tax/i);
  });

  it("localizes the new checklist entries in Spanish", () => {
    const localized = localize(inspect({ ...paloAlto, homeBased: true, industry: "restaurant" }), es);
    expect(localized.items.map((i) => i.title)).toEqual(
      expect.arrayContaining([
        "Compruebe el salario mínimo de comida rápida de California",
        "Presente la exención del registro de negocios desde casa de Palo Alto",
      ]),
    );
  });
});
