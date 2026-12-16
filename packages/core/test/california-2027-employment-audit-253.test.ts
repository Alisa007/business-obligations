import { expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const business: BusinessProfile = {
  state: "CA",
  city: "Sacramento",
  county: "Sacramento",
  entityType: "llc",
  formationDate: "2026-12-18",
  employeeCount: 120,
};
const asOf = "2026-12-20";
const cases = [
  [
    "bereavement-leave",
    "Check California bereavement leave",
    "Starting January 1, 2027, this also covers the death of a designated person related by blood or equivalent to family. The employee may identify that person when requesting leave; an employer can limit this to one designated person per 12 months.",
    ["https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB1149"],
  ],
  [
    "pay-data-reporting",
    "Check California annual pay data reporting",
    "From January 1, 2027, the maximum civil penalty per employee remains $100 for a first failure to file but rises to $1,000 for a subsequent failure.",
    ["https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB1237"],
  ],
  [
    "harassment-prevention-training",
    "Train supervisors and employees on sexual harassment prevention",
    "Beginning January 1, 2028, include the required anti-hate-speech component in the existing training; this does not start a new training cycle.",
    ["https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260AB1803"],
  ],
  [
    "cal-warn-event-notice",
    "Check California WARN notice before layoffs, closure or relocation",
    "Starting January 1, 2027, if AI or other automation causes all or a substantial part of a covered event by replacing jobs, include the technology-displacement heading and the additional details about affected jobs, functions and technology required by SB 951.",
    ["https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB951"],
  ],
  [
    "personnel-record-access-and-training",
    "Respond to California personnel and payroll record requests",
    "Separately, starting January 1, 2027, a duly served written request from the Labor Commissioner has its own stated production date. Late production can bar use of those records in specified proceedings; do not apply an employee-request deadline to that agency request.",
    ["https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB1316"],
  ],
  [
    "workplace-technology-restrictions",
    "Check California workplace surveillance and automated employment decisions",
    "If you use workplace surveillance tools in California, starting January 1, 2027, do not monitor employees in workplace bathrooms except as the law permits, and check employees’ right to leave covered tools outside. Do not use AI surveillance to infer emotions or collect neural data, subject to limited statutory exceptions. Starting July 1, 2027, do not rely solely on an automated decision system for discipline or termination. If you rely on it primarily, require human corroboration and give the separate written notice when communicating the decision. Check the laws for the employee’s data-request right and exceptions.",
    [
      "https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260AB1331",
      "https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260AB1883",
      "https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260SB947",
    ],
  ],
  [
    "immigration-related-workplace-retaliation",
    "Review California immigration-related workplace retaliation protections",
    "Starting January 1, 2027, California’s unfair immigration-related practices law also prohibits covered practices used to prevent someone from exercising protected local, state, or federal employee rights. Review your hiring and workforce policies for retaliatory or coercive practices. This does not change ordinary federal employment eligibility verification duties.",
    ["https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260AB2495"],
  ],
] as const;

it.each(cases)("adds sourced California policy guidance for %s", (_id, title, text, urls) => {
  const result = evaluate(business, { asOf });
  const item = result.items.find((candidate) => candidate.title === title);
  expect(item?.description).toContain(text);
  expect(item?.url).toEqual(expect.arrayContaining([...urls]));
  expect(localizeText(item!.description, es)).not.toBe(item!.description);
  expect(item?.due).toBeUndefined();
  const calendar = buildCalendar(business, { from: "2026-12-20", to: "2028-12-20" });
  expect(calendar.events.some((row) => row.itemId === item?.id)).toBe(false);
  expect(toICS(calendar.events)).not.toContain(title);
});

it("uses the correct California SOS access path for initial and recurring statements without changing due dates", () => {
  const result = evaluate(business, { asOf });
  const initial = result.items.find((row) => row.ruleId === "state.ca-initial-statement");
  const report = result.items.find((row) => row.ruleId === "state.annual-report" && row.state === "CA");
  expect(initial?.nextDue).toBe("2027-03-18");
  expect(initial?.cost).toMatchObject({ amount: 20 });
  expect(report?.nextDue).toBe("2028-12-31");
  for (const row of [initial, report]) {
    expect(row?.description).toContain("establish User Access");
    expect(localizeText(row!.description, es)).toContain("acceso de usuario");
    expect(row?.url).toContain("https://www.sos.ca.gov/business-programs/business-entities/statements");
  }
});

it("does not imply tech tooling or immigration-related violations by employers or businesses without staff", () => {
  for (const title of [cases[5][1], cases[6][1]]) {
    const find = (p: BusinessProfile) => evaluate(p, { asOf }).items.find((row) => row.title === title);
    expect(find(business)?.kind).toBe("prompt");
    expect(find({ ...business, employeeCount: 0 })).toBeUndefined();
    expect(find({ ...business, state: "NV", city: "Reno", county: "Washoe" })).toBeUndefined();
  }
});
