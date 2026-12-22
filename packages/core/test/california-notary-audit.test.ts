import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const from = "2026-12-21";
const profile: BusinessProfile = {
  state: "CA",
  city: "San Diego",
  county: "San Diego",
  entityType: "llc",
  isFormed: true,
  activities: ["notarial-services"],
};
const cases = [
  ["Complete California notary education before the exam", "six-hour", "seis horas"],
  [
    "Submit Live Scan fingerprints for each California notary commission",
    "every commission term",
    "cada período",
  ],
  ["File the California notary oath and $15,000 bond", "30 calendar days", "30 días naturales"],
  ["Keep one active California notary journal", "exclusive control", "control directo y exclusivo"],
  ["Check California notarial fee caps by service date", "January 1, 2027", "1 de enero de 2027"],
  ["Check California rules for non-English notary advertising", "statutory disclaimer", "aviso legal"],
  ["Report changes to a California notary business address", "physical delivery", "medio físico"],
  [
    "File a new California notary oath and bond amendment after a name change",
    "amended commission",
    "nombramiento corregido",
  ],
  [
    "Turn in California notary records when a commission ends",
    "county holding your oath",
    "condado que guarda su juramento",
  ],
] as const;

it.each(cases)("surfaces %s only for a California notary profile", (title, english, spanish) => {
  const plan = evaluate(profile, { asOf: from });
  const item = plan.items.find((x) => x.title === title);
  expect(item?.jurisdiction).toBe("state");
  expect(item?.description).toContain(english);
  expect(item?.url?.[0]).toMatch(/^https:\/\//);
  expect(localize(plan, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
  expect(
    evaluate({ ...profile, state: "OR", city: "Portland", county: "Multnomah" }, { asOf: from }).items.some(
      (x) => x.title === title,
    ),
  ).toBe(false);
  expect(
    evaluate({ ...profile, activities: [], naics: "541110" }, { asOf: from }).items.some(
      (x) => x.title === title,
    ),
  ).toBe(false);
  expect(buildCalendar(profile, { from, to: "2027-12-31" }).events.some((x) => x.title === title)).toBe(
    false,
  );
});

it("keeps a conditional individual commission prompt for a related NAICS", () => {
  const p: BusinessProfile = { ...profile, activities: [], naics: "541110" };
  const plan = evaluate(p, { asOf: from });
  const item = plan.items.find(
    (x) => x.title === "Check who needs an individual California notary commission",
  );
  expect(item?.description).toContain("not their business entities");
  expect(localize(plan, es).items.find((x) => x.id === item?.id)?.description).toContain("no a sus empresas");
  expect(evaluate({ ...p, naics: "722511" }, { asOf: from }).items.some((x) => x.title === item?.title)).toBe(
    false,
  );
});
