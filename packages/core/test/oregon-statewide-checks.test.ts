import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "OR",
  city: "Portland",
  county: "Multnomah",
  entityType: "llc",
  isFormed: true,
  formationDate: "2025-03-18",
};
const asOf = "2026-12-21";
const find = (p: Partial<BusinessProfile>, text: string) =>
  evaluate({ ...base, ...p }, { asOf }).items.find((x) => x.title.includes(text));

it("distinguishes Oregon CAT registration and taxable activity even for sole proprietors", () => {
  const row = find({ entityType: "sole_proprietorship", annualRevenue: 2_000_000 }, "Corporate Activity Tax");
  expect(row?.kind).toBe("prompt");
  expect(row?.description).toMatch(/\$750,000.*\$1 million.*worldwide revenue/);
  expect(find({ annualRevenue: 2_000_000 }, "Oregon entity-level taxes")?.description).not.toContain(
    "tax is due",
  );
});

it("keeps the assumed-name renewal separate from the entity anniversary", () => {
  const row = find({ usesTradeName: true }, "Renew your Oregon assumed business name");
  expect(row?.description).toContain("$50 every two years");
  expect(row?.nextDue).toBeUndefined();
  expect(find({ usesTradeName: false }, "Renew your Oregon assumed business name")).toBeUndefined();
});

it("uses the Oregon registration anniversary and foreign fee only as conditional guidance", () => {
  const row = find({ formationState: "WA" }, "Oregon annual report for your foreign entity");
  expect(row?.cost?.amount).toBe(275);
  expect(row?.nextDue).toBeUndefined();
  expect(find({}, "Annual Report (Oregon)")?.cost?.amount).toBe(100);
  expect(find({ entityType: "nonprofit" }, "Annual Report (Oregon)")?.cost?.amount).toBe(50);
});

it("shows contractor reporting without presenting an unconditional filing or duplicate", () => {
  expect(
    find({ employeeCount: 0, largestContractorPaymentUsd: 500 }, "reporting for independent contractors")
      ?.description,
  ).toContain("more than 20 days");
  expect(
    find({ employeeCount: 3, largestContractorPaymentUsd: 500 }, "reporting for independent contractors"),
  ).toBeUndefined();
  expect(find({ employeeCount: 0 }, "reporting for independent contractors")).toBeUndefined();
});

it("shows the exemption certification rather than enrollment for a qualifying retirement plan", () => {
  expect(find({ employeeCount: 3, hasQualifiedRetirementPlan: true }, "Certify your OregonSaves")?.kind).toBe(
    "prompt",
  );
  expect(
    find({ employeeCount: 3, hasQualifiedRetirementPlan: true }, "Register with OregonSaves"),
  ).toBeUndefined();
  expect(
    find({ employeeCount: 3, hasQualifiedRetirementPlan: false }, "Register with OregonSaves"),
  ).toBeDefined();
});

it("uses the current TriMet rate and distinguishes self-employment and statewide withholding", () => {
  expect(find({ employeeCount: 3 }, "TriMet transit payroll")?.description).toContain("0.8237%");
  expect(find({ employeeCount: 3 }, "Statewide Transit Tax")?.description).toContain("0.1%");
  expect(
    find({ employeeCount: 0, entityType: "sole_proprietorship" }, "TriMet self-employment")?.description,
  ).toContain("OR-TM");
  expect(
    find({ employeeCount: 0, entityType: "sole_proprietorship" }, "Statewide Transit Tax"),
  ).toBeUndefined();
  expect(
    find({ city: "Eugene", county: "Lane", entityType: "sole_proprietorship" }, "TriMet self-employment"),
  ).toBeUndefined();
});

it("does not add an unsupported unclaimed-property date or charity report", () => {
  const row = find({}, "Oregon unclaimed property reporting");
  expect(row?.description).toContain("negative report only");
  expect(buildCalendar(base, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === row?.id)).toBe(
    false,
  );
  expect(find({}, "DOJ charity annual report")).toBeUndefined();
  expect(find({ entityType: "nonprofit" }, "DOJ charity annual report")?.description).toContain(
    "four months and 15 days",
  );
});

it("localizes the Oregon CAT prompt without changing its source", () => {
  const l = localize(evaluate(base, { asOf }), es).items.find(
    (x) => x.title === "Verifique el impuesto de actividad comercial de Oregón",
  );
  expect(l?.description).toContain("$750,000");
  expect(new URL(l?.url?.[0] ?? "https://invalid.example").hostname).toBe("www.oregon.gov");
});
