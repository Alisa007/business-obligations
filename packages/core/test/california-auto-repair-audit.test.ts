import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-21";
const base: BusinessProfile = {
  state: "CA",
  county: "Los Angeles",
  city: "Los Angeles",
  entityType: "llc",
  isFormed: true,
};

const cases = [
  [
    "Check California automotive repair dealer registration",
    "811111",
    "",
    "$200 application",
    "solicitud de $200",
  ],
  [
    "Register each mobile automotive repair vehicle with BAR",
    "",
    "mobile-automotive-repair",
    "each vehicle",
    "cada vehículo",
  ],
  [
    "Renew California automotive repair dealer registration annually",
    "",
    "paid-automotive-repair-referral",
    "$200 annual fee",
    "$200 al año",
  ],
  [
    "Report California automotive repair business license changes",
    "",
    "automotive-repair",
    "within 14 days",
    "dentro de 14 días",
  ],
  [
    "Provide a repair estimate and document customer authorization",
    "",
    "automotive-repair",
    "before repairs begin",
    "antes de iniciar reparaciones",
  ],
  [
    "Give each California auto repair customer an itemized final invoice",
    "",
    "mobile-automotive-repair",
    "registration number of the vehicle",
    "número del vehículo",
  ],
  [
    "Keep California automotive repair records for at least three years",
    "",
    "automotive-repair",
    "unique identifier",
    "identificador único",
  ],
  [
    "Identify the California automotive repair dealer in online ads",
    "",
    "automotive-repair",
    "each advertised location",
    "cada sede anunciada",
  ],
  [
    "License the California Smog Check station separately",
    "",
    "smog-check-station",
    "STAR certification",
    "certificación STAR",
  ],
  [
    "Check individual California Smog Check licenses by role",
    "",
    "smog-check-inspector",
    "every two years",
    "cada dos años",
  ],
] as const;

it.each(cases)("%s", (title, naics, activity, english, spanish) => {
  const p = { ...base, ...(naics ? { naics } : {}), activities: activity ? [activity] : [] };
  const plan = evaluate(p, { asOf: date });
  const rule = plan.items.find((item) => item.title === title);
  expect(rule?.description).toContain(english);
  expect(rule?.state).toBe("CA");
  expect(rule?.jurisdiction).toBe("state");
  expect(rule?.url?.some((url) => new URL(url).hostname === "bar.ca.gov")).toBe(true);
  expect(localize(plan, es).items.find((item) => item.id === rule?.id)?.description).toContain(spanish);
  expect(
    buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((event) => event.title === title),
  ).toBe(false);
});

it("offers registration to explicit mobile, station and paid referral profiles without a NAICS code", () => {
  for (const activity of [
    "mobile-automotive-repair",
    "smog-check-station",
    "paid-automotive-repair-referral",
  ]) {
    const items = evaluate({ ...base, activities: [activity] }, { asOf: date }).items;
    expect(items.find((item) => item.title === cases[0][0])?.reason).toBe(
      "The business reported a covered automotive activity",
    );
  }
});

it("does not infer a smog station or individual inspection role from ordinary body-shop services", () => {
  const items = evaluate(
    { ...base, naics: "811121", activities: ["automotive-repair"] },
    { asOf: date },
  ).items;
  expect(items.some((item) => item.title === cases[0][0])).toBe(true);
  expect(items.some((item) => item.title === cases[8][0] || item.title === cases[9][0])).toBe(false);
});

it("does not give a station checklist or general dealer registration to an inspector acting only as an employee", () => {
  const items = evaluate({ ...base, activities: ["smog-check-inspector"] }, { asOf: date }).items;
  expect(items.some((item) => item.title === cases[9][0])).toBe(true);
  expect(items.some((item) => item.title === cases[0][0] || item.title === cases[8][0])).toBe(false);
});

it("does not treat a referral-only business as a shop doing the repairs", () => {
  const items = evaluate({ ...base, activities: ["paid-automotive-repair-referral"] }, { asOf: date }).items;
  expect(items.some((item) => item.title === cases[2][0])).toBe(true);
  expect(
    items.some((item) =>
      [cases[1][0], cases[4][0], cases[5][0], cases[6][0]].some((title) => title === item.title),
    ),
  ).toBe(false);
});

it("does not infer California shop activity from out-of-state operations", () => {
  const items = evaluate(
    {
      ...base,
      state: "OR",
      county: "Marion",
      city: "Salem",
      activities: ["mobile-automotive-repair"],
    },
    { asOf: date },
  ).items;
  expect(items.some((item) => cases.some(([title]) => title === item.title))).toBe(false);
});
