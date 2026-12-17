import { listRules } from "business-obligations";
import { PROFILE_PARAMS } from "business-obligations-ui";
import { describe, expect, it } from "vitest";

/** What the form works out from an answer rather than asking: the place from the ZIP code, the industry from the NAICS code. */
const DERIVED = ["state", "city", "county", "industry", "activities"];

/**
 * Inputs a rule reads that the form cannot ask yet, so a plan cannot depend on them. The list is checked both ways:
 * a rule that starts reading a new input fails this test until the form asks for it or it is listed here, and an
 * input the form starts asking for fails it until it is taken off the list.
 */
const NOT_ASKED = [
  "alcoholActivity",
  "buildingUse",
  "buildingYearBuilt",
  "businessAgeYears",
  "businessPropertyValueUsd",
  "californiaDoingBusiness",
  "californiaFictitiousNameFiledOn",
  "californiaFreelanceContractTotalUsd",
  "californiaHarassmentCoveredWorkerCount",
  "californiaIndependentContractorReportRequired",
  "californiaLlcTotalIncomeUsd",
  "californiaMarketplaceOnly",
  "californiaPayrollRegistered",
  "californiaPayrollThresholdDate",
  "californiaQuarterlyWagesUsd",
  "californiaRegistrationDate",
  "californiaUnclaimedPropertySchedule",
  "cannabisActivity",
  "commercialVehicles",
  "disturbedAcres",
  "disturbsPaint",
  "dissolutionDate",
  "firstTaxYearStartDate",
  "floorAreaSqFt",
  "formationState",
  "hasAutomatedPayrollSystem",
  "hasCaliforniaNotifiableDataBreach",
  "hasQualifiedRetirementPlan",
  "inUnincorporatedArea",
  "licenseClass",
  "multistate",
  "placerTotCollectedPriorFiscalYearUsd",
  "projectTypes",
  "projectValueUsd",
  "quarterlyPayrollUsd",
];

describe("the form and the rules' inputs", () => {
  const asked = new Set<string>([...Object.keys(PROFILE_PARAMS), ...DERIVED]);
  const read = [...new Set(listRules().flatMap((rule) => rule.inputs as string[]))].sort();

  it("ask for every input a rule reads, except the ones listed as not asked yet", () => {
    expect(read.filter((input) => !asked.has(input))).toEqual([...NOT_ASKED].sort());
  });

  it("list no input that the form asks for or that no rule reads", () => {
    for (const input of NOT_ASKED) {
      expect(read, `${input} is not read by any rule`).toContain(input);
      expect(asked.has(input), `${input} is asked for: take it off the list`).toBe(false);
    }
  });
});
