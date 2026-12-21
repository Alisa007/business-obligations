import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const date = "2026-12-21";
const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "Alpine",
  inUnincorporatedArea: true,
  entityType: "llc",
  isFormed: true,
};
const cases = [
  [
    "secondhand-dealer",
    "Check the California secondhand dealer license with local licensing",
    "through your local police or sheriff",
    "policía local o al alguacil",
    "oag.ca.gov",
    "state",
  ],
  [
    "secondhand-dealer",
    "Report covered California secondhand transactions through CAPSS",
    "next business day",
    "siguiente día hábil",
    "leginfo.legislature.ca.gov",
    "state",
  ],
  [
    "secondhand-handheld-electronics",
    "Complete missing CAPSS identifiers for covered handheld electronics",
    "10 working days",
    "10 días hábiles",
    "leginfo.legislature.ca.gov",
    "state",
  ],
  [
    "pawnbroker",
    "Correct a California CAPSS report after an error notice",
    "three-business-day correction",
    "tres días hábiles",
    "leginfo.legislature.ca.gov",
    "state",
  ],
  [
    "secondhand-dealer",
    "Check the California hold before disposing of covered secondhand goods",
    "starts when acquisition is reported",
    "cuando se reporta su adquisición",
    "oag.ca.gov",
    "state",
  ],
  [
    "pawnbroker",
    "Complete California pawnbroker education for application or renewal",
    "eight hours",
    "ocho horas",
    "oag.ca.gov",
    "state",
  ],
  [
    "pawnbroker",
    "File the separate California pawnbroker license bond",
    "$20,000",
    "$20,000",
    "leginfo.legislature.ca.gov",
    "state",
  ],
  [
    "pawnbroker",
    "Document California pawnbroker financial resources before initial licensure",
    "$100,000",
    "$100,000",
    "leginfo.legislature.ca.gov",
    "state",
  ],
  [
    "secondhand-dealer",
    "Use the San Diego Sheriff’s dealer license for an unincorporated location",
    "$697",
    "$697",
    "www.sdsheriff.gov",
    "county",
  ],
  [
    "pawnbroker",
    "Keep three years of San Diego County dealer reports",
    "three years",
    "tres años",
    "www.sdsheriff.gov",
    "county",
  ],
] as const;

it.each(cases)("%s: %s", (activity, title, english, spanish, host, jurisdiction) => {
  const p = { ...base, activities: [activity] };
  const plan = evaluate(p, { asOf: date });
  const item = plan.items.find((i) => i.title === title);
  expect(item?.jurisdiction).toBe(jurisdiction);
  expect(item?.description).toContain(english);
  expect(item?.url?.some((url) => new URL(url).hostname === host)).toBe(true);
  expect(localize(plan, es).items.find((i) => i.id === item?.id)?.description).toContain(spanish);
  expect(buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((e) => e.title === title)).toBe(
    false,
  );
});

it("does not send incorporated businesses to the county Sheriff license route", () => {
  const plan = evaluate(
    { ...base, city: "San Diego", inUnincorporatedArea: false, activities: ["pawnbroker"] },
    { asOf: date },
  );
  expect(
    plan.items.some((i) => cases.some(([, title, , , , j]) => j === "county" && title === i.title)),
  ).toBe(false);
  expect(plan.items.some((i) => i.title === cases[6][1])).toBe(true);
});
it("does not presume that an ordinary dealer makes pawn loans or receives handheld electronics", () => {
  const plan = evaluate({ ...base, activities: ["secondhand-dealer"] }, { asOf: date });
  expect(
    plan.items.some((i) =>
      [cases[2][1], cases[5][1], cases[6][1], cases[7][1]].some((title) => title === i.title),
    ),
  ).toBe(false);
});
it("does not infer CAPSS duties from generic used-merchandise NAICS or Oregon business activity", () => {
  for (const p of [
    { ...base, naics: "459510" },
    {
      ...base,
      state: "OR",
      county: "Marion",
      city: "Salem",
      activities: ["pawnbroker", "secondhand-dealer"],
    },
  ]) {
    expect(evaluate(p, { asOf: date }).items.some((i) => cases.some((row) => row[1] === i.title))).toBe(
      false,
    );
  }
});
