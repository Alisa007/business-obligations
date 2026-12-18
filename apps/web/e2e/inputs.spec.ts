import { evaluate } from "business-obligations";
import {
  DETAIL_FIELDS,
  NUMBER_FIELDS,
  PROFILE_PARAMS,
  messages,
  type DetailField,
  type NumberField,
} from "business-obligations-ui";
import { expect, test } from "@playwright/test";
import { openPlan, openSection } from "./helpers";

// Every form input is taken from the form's own tables (what it asks, the address parameter of each), so a new
// input is tested here without writing it down again; only its label and the section it sits in are named below.
const en = messages.en;

const NUMBER_LABEL: Record<Exclude<NumberField, "fiscalYearEndMonth">, string> = {
  employeeCount: en.profile.employees,
  fullTimeEmployeeCount: en.profileForm.fullTime,
  ownerCount: en.profileForm.owners,
  annualPayroll: en.profileForm.payroll,
  annualRevenue: en.profileForm.revenue,
  annualNetIncome: en.profileForm.netIncome,
  largestContractorPaymentUsd: en.profileForm.contractor,
  priorYearPayrollTaxLiability: en.profileForm.priorTax,
  businessPropertyValueUsd: en.profileForm.propertyValue,
  quarterlyPayrollUsd: en.profileForm.quarterlyPayroll,
};
const SECTION: Record<Exclude<NumberField, "fiscalYearEndMonth">, string> = {
  employeeCount: "Size",
  fullTimeEmployeeCount: "Size",
  ownerCount: "Size",
  annualPayroll: "Money (USD)",
  annualRevenue: "Money (USD)",
  annualNetIncome: "Money (USD)",
  largestContractorPaymentUsd: "Money (USD)",
  priorYearPayrollTaxLiability: "Money (USD)",
  businessPropertyValueUsd: "Money (USD)",
  quarterlyPayrollUsd: "Money (USD)",
};

test.describe("every number in the form", () => {
  // the fiscal year end is chosen from the months, not typed
  for (const field of NUMBER_FIELDS.filter((f) => f !== "fiscalYearEndMonth")) {
    test(`${field} is kept in the address and can be cleared`, async ({ page }) => {
      await openPlan(page, "?zip=78701&type=llc");
      await openSection(page, SECTION[field]);
      const input = page.getByRole("textbox", { name: NUMBER_LABEL[field], exact: true });
      await input.fill("3");
      await expect(page).toHaveURL(new RegExp(`[?&]${PROFILE_PARAMS[field]}=3(&|$)`));
      await expect(page.getByRole("tab", { name: /Launch plan/ })).toBeVisible();
      await input.fill("");
      await expect(page).not.toHaveURL(new RegExp(`[?&]${PROFILE_PARAMS[field]}=`));
    });
  }

  test("the fiscal year end is chosen from the months", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await openSection(page, "Tax");
    expect(NUMBER_FIELDS).toContain("fiscalYearEndMonth");
    await page.getByRole("combobox", { name: en.profileForm.fiscalMonth }).click();
    await page.getByRole("option", { name: "June" }).click();
    await expect(page).toHaveURL(new RegExp(`[?&]${PROFILE_PARAMS.fiscalYearEndMonth}=6(&|$)`));
  });

  test("a number that is not a number is not kept", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await openSection(page, "Money (USD)");
    await page.getByRole("textbox", { name: "Annual payroll", exact: true }).fill("abc");
    await expect(page).not.toHaveURL(/payroll=abc/);
  });
});

test.describe("every yes/no detail in the form", () => {
  for (const field of DETAIL_FIELDS) {
    test(`${field} goes round: yes, no, not answered`, async ({ page }) => {
      // the S election is asked of the corporations that can make one
      await openPlan(page, `?zip=78701&type=${field === "sCorpElection" ? "pc" : "llc"}`);
      await openSection(page, "Details");
      const box = page.getByRole("checkbox", { name: en.profile.detailLabels[field] });
      const param = PROFILE_PARAMS[field];
      await box.click();
      await expect(page).toHaveURL(new RegExp(`[?&]${param}=1(&|$)`));
      await box.click();
      await expect(page).toHaveURL(new RegExp(`[?&]${param}=0(&|$)`));
      await box.click();
      await expect(page).not.toHaveURL(new RegExp(`[?&]${param}=`));
    });
  }

  test("the S election is not asked of an LLC", async ({ page }) => {
    await openPlan(page, "?zip=78701&type=llc");
    await openSection(page, "Details");
    await expect(page.getByRole("checkbox", { name: en.profile.detailLabels.sCorpElection })).toHaveCount(0);
  });
});

/** The obligations that saying "yes" to a detail adds (the engine is the judge of what each answer changes). */
const PROFILE = { entityType: "llc", zip: "78701", city: "Austin", county: "Travis", state: "TX" } as const;
const added = (field: DetailField) => {
  const no = new Set(evaluate({ ...PROFILE, isFormed: true, [field]: false }).items.map((item) => item.id));
  return evaluate({ ...PROFILE, isFormed: true, [field]: true }).items.filter((item) => !no.has(item.id));
};

test.describe("what each yes/no detail changes", () => {
  for (const field of DETAIL_FIELDS.filter((f) => f !== "sCorpElection" && added(f).length > 0)) {
    test(`saying yes to ${field} puts what it adds in the plan`, async ({ page }) => {
      const expected = added(field);
      await openPlan(page, `?zip=78701&type=llc&formed=1&${PROFILE_PARAMS[field]}=1`);
      const text: string[] = [];
      for (const tab of [/Launch plan/, /Obligations/]) {
        await page.getByRole("tab", { name: tab }).click();
        text.push(await page.getByRole("tabpanel").innerText());
      }
      const shown = text.join("\n");
      const missing = expected.filter((item) => !shown.includes(item.title)).map((item) => item.title);
      expect(missing).toEqual([]);
    });
  }
});
