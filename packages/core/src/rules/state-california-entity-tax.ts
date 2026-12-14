import type { ItemDraft, ResolvedProfile, Rule } from "../types";
import { isCorpLike, isLlcLike, isLlcSubtype, isNonprofit, isPhysical, taxedAsCorporation } from "../entity";

const VARIES = (note: string) => ({ basis: "varies" as const, currency: "USD" as const, note });
const CONDITIONAL = { kind: "prompt", verificationLevel: "page_only" } as const;
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

const CA_FTB = "California Franchise Tax Board";
/** Month arithmetic for California entity installments, which fall on the 15th. */
const caMonthDay = (date: string, offset: number, day: "01" | "15") => {
  const month = Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1 + offset;
  return `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}-${day}`;
};
const caNextFiscalStart = (date: string, endMonth: number) =>
  caMonthDay(date, ((endMonth - Number(date.slice(5, 7)) + 12) % 12) + 1, "01");

const CA_LLC = "https://www.ftb.ca.gov/file/business/types/limited-liability-company/index.html";
export const CA_FTB_NEXUS = "https://www.ftb.ca.gov/file/business/doing-business-in-california.html";
const CA_CORPORATIONS = "https://www.ftb.ca.gov/forms/misc/1060.html";
const CA_SB122 = "https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/index.html";

export const caEntityTaxReason = (p: ResolvedProfile): string | undefined =>
  p.formationState === "CA" || p.californiaRegistrationDate
    ? "Entity formed or registered in California"
    : p.presence.some((x) => x.state === "CA" && isPhysical(x)) || p.californiaDoingBusiness
      ? "Entity does business in California"
      : undefined;

const californiaLLCFee = (income: number) =>
  income >= 5_000_000 ? 11_790 : income >= 1_000_000 ? 6_000 : income >= 500_000 ? 2_500 : 900;

export const californiaEntityTax: Rule = {
  id: "state.ca-franchise-tax",
  description: "California minimum franchise tax, annual tax and LLC fee",
  inputs: [
    "entityType",
    "state",
    "isFormed",
    "formationState",
    "multistate",
    "llcTaxClassification",
    "sCorpElection",
    "californiaRegistrationDate",
    "californiaDoingBusiness",
    "firstTaxYearStartDate",
    "fiscalYearEndMonth",
    "formationDate",
    "californiaLlcTotalIncomeUsd",
  ],
  when: (p) => p.isFormed && !!caEntityTaxReason(p) && (isLlcLike(p) || (isCorpLike(p) && !isNonprofit(p))),
  items: (p) => {
    const corp = taxedAsCorporation(p);
    const military =
      " A qualifying sole owner deployed during the tax year may claim an annual or minimum tax exemption before 2030 if the CA-source income is $250,000 or less and the business runs at a loss or ceases operations. Check FTB’s deployment definition; separate filing and fee rules still apply.";
    const llc = isLlcSubtype(p);
    const first = p.firstTaxYearStartDate;
    const year = first ? Number(first.slice(0, 4)) : undefined;
    const sb122 = !corp && year !== undefined && year >= 2027 && year <= 2029;
    const reason = caEntityTaxReason(p)!;
    const reg = p.formationState === "CA" ? undefined : p.californiaRegistrationDate;
    const nextRegYear = reg && caNextFiscalStart(reg, p.fiscalYearEndMonth);
    const regYearStart = nextRegYear && caMonthDay(nextRegYear, -12, "01");
    const originalStart = first ?? p.formationDate;
    const lateEntry =
      reg &&
      regYearStart &&
      originalStart &&
      originalStart < regYearStart &&
      reg > caMonthDay(regYearStart, 3, "15")
        ? nextRegYear
        : undefined;
    const out: ItemDraft[] = [
      {
        title: corp ? "Review California minimum franchise tax" : "Pay California annual entity tax",
        category: "payment",
        jurisdiction: "state",
        state: "CA",
        authority: CA_FTB,
        description: corp
          ? "The minimum is generally $800. A newly incorporated or qualified corporation generally does not owe the minimum in its first taxable year, but still owes any applicable income tax. LLCs taxed as corporations should verify their treatment with FTB." +
            military
          : "The annual tax is generally $800. Under SB 122, qualifying newly formed LLCs not taxed as corporations, LPs and LLPs pay $400 for the first taxable year if it begins in 2027, 2028 or 2029, then $800 in later years. Verify short-year exceptions with FTB." +
            (llc ? military : "") +
            (llc && p.formationState !== "CA"
              ? " An existing out-of-state LLC that first registers or begins business in California after its normal installment date generally pays immediately at the earlier of those events."
              : ""),
        ...(!corp && llc
          ? {
              rrule: "FREQ=YEARLY;BYMONTHDAY=15;X-MONTHS=3",
              anchor: "fiscal_year_start" as const,
              ...(lateEntry ? { dueNotBefore: lateEntry } : {}),
              deadline: lateEntry
                ? "For the year of entry, confirm the payment date with FTB; later years use the normal schedule"
                : "Generally the 15th day of the 4th month of the tax year; verify the initial short-year deadline",
            }
          : {
              frequency: "ongoing" as const,
              deadline: "Check the FTB instructions for your California entity type and tax year",
            }),
        cost: corp
          ? VARIES("The first-year minimum may not apply; applicable income tax is separate.")
          : sb122
            ? VARIES(
                "The first taxable year provided is in the SB 122 window: $400 if the new entity qualifies, then $800 in later years.",
              )
            : VARIES(
                first === undefined
                  ? "Generally $800; $400 for an eligible first taxable year beginning in 2027–2029."
                  : "Generally $800; the first taxable year provided is outside the SB 122 reduction window.",
              ),
        reason,
        url: corp
          ? [CA_CORPORATIONS, CA_FTB_NEXUS, "https://www.ftb.ca.gov/forms/2025/2025-100-booklet.html"]
          : [
              llc
                ? "https://www.ftb.ca.gov/forms/misc/3556.html"
                : p.entityType === "lp"
                  ? "https://www.ftb.ca.gov/file/when-to-file/due-dates-business.html"
                  : "https://www.ftb.ca.gov/file/business/types/limited-liability-company/limited-liability-partnership.html",
              CA_SB122,
              CA_FTB_NEXUS,
            ],
      },
    ];
    const income = p.californiaLlcTotalIncomeUsd;
    if (llc && !corp && (income === undefined || income >= 250_000)) {
      const nextFullYear = first && caNextFiscalStart(first, p.fiscalYearEndMonth);
      const shortYear =
        first && nextFullYear && caMonthDay(first, 5, "15") >= nextFullYear ? nextFullYear : undefined;
      out.push({
        key: "llc-fee",
        title:
          income === undefined
            ? "Check whether the California LLC fee applies (Form 3536)"
            : "Pay California LLC fee (Form 3536)",
        category: "payment",
        jurisdiction: "state",
        state: "CA",
        authority: CA_FTB,
        description:
          "The tiered fee uses total income from or attributable to California, including applicable cost of goods sold, not total worldwide revenue. It applies at $250,000 or more. For a tax year ending before the normal estimated fee date, no estimate is due; pay the fee by the original Form 568 deadline instead.",
        ...(income === undefined
          ? { ...CONDITIONAL, frequency: "ongoing" as const }
          : {
              rrule: "FREQ=YEARLY;BYMONTHDAY=15;X-MONTHS=5",
              anchor: "fiscal_year_start" as const,
              ...(shortYear ? { dueNotBefore: shortYear } : {}),
            }),
        deadline: shortYear
          ? "Initial short year: pay by the original Form 568 deadline; later years use the normal estimated fee schedule"
          : "Estimated fee due the 15th day of the 6th month of the tax year",
        cost:
          income === undefined
            ? VARIES("Calculate California-source total income before choosing a fee tier.")
            : { basis: "flat", amount: californiaLLCFee(income), currency: "USD" },
        reason: income === undefined ? reason : `California-source total income is ${usd(income)}`,
        url: [CA_LLC, "https://www.ftb.ca.gov/forms/misc/3556.html"],
      });
    }
    return out;
  },
};
