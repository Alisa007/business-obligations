import { employerItems } from "./state-employer";
import { louisianaIncomeReturns, louisianaSalesTax } from "./state-louisiana";
import { describeFee, feeCost, penaltyOf } from "../fee";
import { addDays } from "../iso";
import { draftSchedule, resolveSchedule } from "../rrule";
import type { ItemDraft, Presence, ResolvedProfile, Rule } from "../types";
import { professionBoard, stateInfo as info } from "../data";
import { DUTY_ITEMS } from "../data/duties";
import { EMPLOYER_ITEMS } from "../data/employers";
import { applicable, extras } from "./local";
import { countyLabel } from "../jurisdiction";
import type { BoardRef } from "../data";
import type { EntityTaxDetail, ReportRule } from "../data/types";
import { isCorpLike, isLlcLike, isLlcSubtype, isProfessionalEntity, isSeparateEntity } from "../entity";

const CA_FBN_SOURCES = [
  "https://www.sos.ca.gov/business-programs/business-entities/faqs",
  "https://www.sutter.gov/government/county-departments/clerk-recorder/fictitious-business-name-statements",
  "https://tularecounty.ca.gov/assessor/county-clerk-recorder/fictitious-business-names/frequently-asked-questions",
];

function californiaFbnExpiry(filed: string): string {
  const year = Number(filed.slice(0, 4)) + 5;
  const month = Number(filed.slice(5, 7));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(Number(filed.slice(8, 10)), lastDay);
  return `${String(year)}-${filed.slice(5, 7)}-${String(day).padStart(2, "0")}`;
}

/** Employees or property in the state. */
const physical = (x: Presence) => x.home || x.employeeCount > 0 || x.hasProperty;

/** States where the entity physically operates, home state first. */
const operating = (p: ResolvedProfile) => p.presence.filter(physical);

/** States where the entity must be registered: formation state plus every operating state. */
const registeredIn = (p: ResolvedProfile): string[] => [
  ...new Set([p.formationState, ...operating(p).map((x) => x.state)]),
];

export type ReportKey = "llcReport" | "corpReport" | "lpReport" | "llpReport";

/** Which of a state's report definitions applies to the entity. */
export const reportKey = (p: ResolvedProfile, state: string): ReportKey => {
  const s = info(state);
  if (p.entityType === "lp" && s.lpReport !== undefined) {
    return "lpReport";
  }
  if (p.entityType === "llp" && s.llpReport !== undefined) {
    return "llpReport";
  }
  if (isLlcLike(p)) {
    if (
      s.llcReport === null &&
      s.llcReportAppliesWhenTaxedAsCorp &&
      p.taxTreatment !== "sole_prop" &&
      p.taxTreatment !== "partnership"
    ) {
      return "corpReport";
    }
    return "llcReport";
  }
  return "corpReport";
};

const reportFor = (p: ResolvedProfile, state: string): ReportRule | null =>
  info(state)[reportKey(p, state)] ?? null;

const FREE = (note: string) => ({ basis: "none" as const, amount: 0, currency: "USD" as const, note });
const VARIES = (note: string) => ({ basis: "varies" as const, currency: "USD" as const, note });

const CONDITIONAL = { kind: "prompt", verificationLevel: "page_only" } as const;
const CA_FTB = "California Franchise Tax Board";
const CA_LLC = "https://www.ftb.ca.gov/file/business/types/limited-liability-company/index.html";
const CA_FTB_NEXUS = "https://www.ftb.ca.gov/file/business/doing-business-in-california.html";
const CA_CORPORATIONS = "https://www.ftb.ca.gov/forms/misc/1060.html";
const CA_SB122 = "https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/index.html";
const CA_MARKETPLACE = "https://cdtfa.ca.gov/formspubs/pub51/getting-started-and-filing-your-return.htm";
const CA_SOS_STATEMENT = "https://www.sos.ca.gov/business-programs/business-entities/statements";

const taxAsCorporation = (p: ResolvedProfile) => p.taxTreatment === "c_corp" || p.taxTreatment === "s_corp";
const caRegistration = (p: ResolvedProfile) =>
  p.californiaRegistrationDate ?? (p.formationState === "CA" ? p.formationDate : undefined);
const caEntityTaxReason = (p: ResolvedProfile): string | undefined =>
  p.formationState === "CA" || p.californiaRegistrationDate
    ? "Entity formed or registered in California"
    : operating(p).some((x) => x.state === "CA") || p.californiaDoingBusiness
      ? "Entity does business in California"
      : undefined;

const californiaLLCFee = (income: number) =>
  income >= 5_000_000 ? 11_790 : income >= 1_000_000 ? 6_000 : income >= 500_000 ? 2_500 : 900;

const registeredAgent = (state: string, reason: string): ItemDraft => {
  const s = info(state);
  return {
    title: `Maintain a registered agent in ${s.name}`,
    category: "registration",
    jurisdiction: "state",
    state,
    authority: s.filing.name,
    description: `A person or service with a physical ${s.name} address to receive legal notices and service of process; listed with ${s.filing.name}.`,
    frequency: "ongoing",
    cost: VARIES(
      "Commercial registered agents set their own annual price; acting as your own agent is free.",
    ),
    reason,
    url: s.links.formation,
  };
};

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Whether the profile's revenue puts it over a state's gross-receipts or margin tax threshold. */
function entityTaxStatus(p: ResolvedProfile, d: EntityTaxDetail): string {
  const t = usd(d.thresholdUsd);
  if (p.annualRevenue > d.thresholdUsd) {
    return `Annual revenue of ${usd(p.annualRevenue)} exceeds the ${t} threshold, so tax is due.`;
  }
  if (p.annualRevenue > 0) {
    return `Annual revenue of ${usd(p.annualRevenue)} is at or below the ${t} threshold, so no tax is due (a filing may still be required).`;
  }
  return `Tax is due only when annual revenue exceeds ${t}.`;
}

export const stateRules: Rule[] = [
  {
    id: "state.formation",
    description: "Formation filing for entities not yet formed",
    inputs: ["isFormed", "entityType", "formationState"],
    when: (p) => !p.isFormed && isSeparateEntity(p),
    items: (p) => {
      const s = info(p.formationState);
      return {
        title: `File formation documents with the ${s.filing.name}`,
        category: "filing",
        jurisdiction: "state",
        state: p.formationState,
        authority: s.filing.name,
        description: isLlcSubtype(p)
          ? "Articles of Organization (Certificate of Formation/Organization in some states)."
          : p.entityType === "lp"
            ? "Certificate of Limited Partnership."
            : p.entityType === "llp"
              ? "Statement/Certificate of Limited Liability Partnership registration."
              : p.entityType === "nonprofit"
                ? "Articles of Incorporation for a nonprofit corporation."
                : p.entityType === "benefit_corp"
                  ? "Articles of Incorporation stating benefit corporation status."
                  : p.entityType === "pc"
                    ? "Articles of Incorporation for a professional corporation."
                    : "Articles of Incorporation (Certificate of Incorporation in some states).",
        frequency: "once",
        reason: "Entity has not been formed yet",
        url: s.links.formation,
      };
    },
  },
  {
    id: "state.registered-agent",
    description: "Registered agent in the formation state and each operating state",
    inputs: ["entityType", "formationState", "multistate"],
    when: isSeparateEntity,
    items: (p) =>
      registeredIn(p).map((code) =>
        registeredAgent(
          code,
          code === p.formationState
            ? `${p.entityType} formed in ${code}`
            : `Foreign registration in ${code} requires a local registered agent`,
        ),
      ),
  },
  {
    id: "state.foreign-qualification",
    description: "Foreign registration where the entity operates outside its formation state",
    inputs: ["entityType", "formationState", "multistate"],
    when: (p) => isSeparateEntity(p) && registeredIn(p).some((c) => c !== p.formationState),
    items: (p) =>
      registeredIn(p)
        .filter((c) => c !== p.formationState)
        .map((code) => {
          const s = info(code);
          return {
            title: `Register as a foreign ${isLlcLike(p) ? "LLC" : "entity"} in ${s.name}`,
            category: "registration" as const,
            jurisdiction: "state" as const,
            state: code,
            authority: s.filing.name,
            description:
              "Certificate of Authority / Foreign Registration, with a certificate of good standing from the formation state, required to do business here.",
            frequency: "once" as const,
            reason: `Formed in ${p.formationState} with employees or property in ${code}`,
            url: s.links.formation,
          };
        }),
  },
  {
    id: "state.llc-publication",
    description: "Post-formation newspaper publication for LLCs",
    inputs: ["entityType", "formationState"],
    when: (p) => isLlcSubtype(p) && !!info(p.formationState).llcPublication,
    items: (p) => ({
      title: `LLC publication requirement (${info(p.formationState).name})`,
      category: "filing",
      jurisdiction: "state",
      state: p.formationState,
      authority: info(p.formationState).filing.name,
      description: info(p.formationState).llcPublication!,
      frequency: "once",
      cost: VARIES(
        "The newspaper sets its price for the notice, plus any state filing fee for the proof of publication.",
      ),
      reason: `LLC formed in ${p.formationState}`,
      url: info(p.formationState).links.formation,
    }),
  },
  {
    id: "state.ca-initial-statement",
    description: "California first Statement of Information for LLCs and stock corporations",
    inputs: [
      "entityType",
      "isFormed",
      "formationState",
      "multistate",
      "formationDate",
      "californiaRegistrationDate",
    ],
    when: (p) =>
      p.isFormed &&
      (isLlcSubtype(p) || (isCorpLike(p) && p.entityType !== "nonprofit")) &&
      (registeredIn(p).includes("CA") || !!p.californiaRegistrationDate),
    items: (p) => {
      const date = caRegistration(p);
      return {
        title: "File the initial California Statement of Information",
        category: "filing",
        jurisdiction: "state",
        state: "CA",
        authority: "California Secretary of State",
        description:
          "The initial filing is separate from the recurring Statement of Information. For a business formed elsewhere, count from its first California registration, not its formation elsewhere.",
        frequency: "once",
        deadline: "Within 90 days of initial California formation or registration",
        ...(date ? { due: { type: "date", date: addDays(date, 90) } } : {}),
        reason: "A California LLC or stock corporation, or an equivalent entity registering in California",
        url: [CA_SOS_STATEMENT],
      };
    },
  },
  {
    id: "state.annual-report",
    description: "Annual or biennial entity report with fee and deadline",
    inputs: ["entityType", "formationState", "isFormed", "multistate", "formationDate"],
    when: (p) => isSeparateEntity(p) && p.isFormed && registeredIn(p).some((c) => reportFor(p, c) !== null),
    items: (p) =>
      registeredIn(p)
        .filter((c) => reportFor(p, c) !== null)
        .map((code) => {
          const s = info(code);
          const r = reportFor(p, code)!;
          const foreign = code !== p.formationState;
          const schedule = resolveSchedule(r);
          return {
            title: `${r.title ?? (schedule.frequency === "annual" ? "File Annual Report" : schedule.frequency === "biennial" ? "File Biennial Report" : "File Periodic Report")} (${s.name}${foreign ? ", foreign entity" : ""})`,
            category: "filing" as const,
            jurisdiction: "state" as const,
            state: code,
            authority: s.filing.name,
            description: `Fee: ${describeFee(r.feeDetail)}. Required to keep the entity in good standing.`,
            ...draftSchedule(r),
            ...feeCost(r),
            ...penaltyOf(r),
            reason: foreign
              ? `Registered as a foreign ${p.entityType} in ${code}`
              : `${p.entityType} formed in ${code}`,
            url: s.links.annualReport,
          };
        }),
  },
  {
    id: "state.entity-tax",
    description: "Entity-level income, franchise or gross-receipts taxes",
    inputs: [
      "entityType",
      "isFormed",
      "multistate",
      "sCorpElection",
      "ownerCount",
      "hasTaxExemptStatus",
      "formationState",
      "californiaRegistrationDate",
      "californiaDoingBusiness",
    ],
    when: (p) => p.isFormed && p.entityType !== "sole_proprietorship",
    items: (p) => {
      const states = operating(p);
      if (isSeparateEntity(p) && caEntityTaxReason(p) && !states.some((x) => x.state === "CA")) {
        states.push({ state: "CA", home: false, hasProperty: false, employeeCount: 0 });
      }
      return states.flatMap((x): ItemDraft[] => {
        const s = info(x.state);
        if (x.state === "LA") {
          return louisianaIncomeReturns(x, p, s);
        }
        return [
          {
            title: `Register for and file ${s.name} entity-level taxes`,
            category: "filing" as const,
            jurisdiction: "state" as const,
            state: x.state,
            authority: s.revenue.name,
            description: s.entityTaxDetail
              ? `${s.entityTax}. ${s.entityTaxDetail.summary}. ${entityTaxStatus(p, s.entityTaxDetail)}`
              : `${s.entityTax}.`,
            rrule: "FREQ=YEARLY",
            anchor: "announced",
            cost: VARIES(
              "The tax depends on the entity's income, receipts or capital; there is no separate filing fee.",
            ),
            reason:
              x.state === "CA" && caEntityTaxReason(p)
                ? caEntityTaxReason(p)!
                : `${p.entityType} with ${x.home ? "its principal place of business" : "employees or property"} in ${x.state}`,
            url: x.state === "CA" ? [...s.links.entityTax, CA_FTB_NEXUS] : s.links.entityTax,
          },
        ];
      });
    },
  },
  {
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
      "californiaLlcTotalIncomeUsd",
    ],
    when: (p) =>
      p.isFormed &&
      !!caEntityTaxReason(p) &&
      (isLlcLike(p) || (isCorpLike(p) && p.entityType !== "nonprofit")),
    items: (p) => {
      const corp = taxAsCorporation(p);
      const llc = isLlcSubtype(p);
      const first = p.firstTaxYearStartDate;
      const year = first ? Number(first.slice(0, 4)) : undefined;
      const sb122 = !corp && year !== undefined && year >= 2027 && year <= 2029;
      const reason = caEntityTaxReason(p)!;
      const out: ItemDraft[] = [
        {
          title: corp ? "Review California minimum franchise tax" : "Pay California annual entity tax",
          category: "payment",
          jurisdiction: "state",
          state: "CA",
          authority: CA_FTB,
          description: corp
            ? "The minimum is generally $800. A newly incorporated or qualified corporation generally does not owe the minimum in its first taxable year, but still owes any applicable income tax. LLCs taxed as corporations should verify their treatment with FTB."
            : "The annual tax is generally $800. Under SB 122, qualifying newly formed LLCs not taxed as corporations, LPs and LLPs pay $400 for the first taxable year if it begins in 2027, 2028 or 2029, then $800 in later years. Verify short-year exceptions with FTB.",
          ...(!corp && llc
            ? {
                rrule: "FREQ=YEARLY;BYMONTHDAY=15;X-MONTHS=3",
                anchor: "fiscal_year_start" as const,
                deadline:
                  "Generally the 15th day of the 4th month of the tax year; verify the initial short-year deadline",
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
            ? [CA_CORPORATIONS, CA_FTB_NEXUS]
            : [
                llc
                  ? CA_LLC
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
            "The tiered fee uses total income from or attributable to California, including applicable cost of goods sold, not total worldwide revenue. It applies at $250,000 or more.",
          ...(income === undefined
            ? { ...CONDITIONAL, frequency: "once" as const }
            : { rrule: "FREQ=YEARLY;BYMONTHDAY=15;X-MONTHS=5", anchor: "fiscal_year_start" as const }),
          deadline: "Estimated fee due the 15th day of the 6th month of the tax year",
          cost:
            income === undefined
              ? VARIES("Calculate California-source total income before choosing a fee tier.")
              : { basis: "flat", amount: californiaLLCFee(income), currency: "USD" },
          reason: income === undefined ? reason : `California-source total income is ${usd(income)}`,
          url: [CA_LLC, "https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/2024/06.html"],
        });
      }
      return out;
    },
  },
  {
    id: "state.business-license",
    description: "General state business license",
    inputs: ["state", "multistate"],
    when: (p) => operating(p).some((x) => !!info(x.state).businessLicense),
    items: (p) =>
      operating(p)
        .filter((x) => !!info(x.state).businessLicense)
        .map((x) => {
          const s = info(x.state);
          const l = s.businessLicense!;
          return {
            title: l.title,
            category: "license" as const,
            jurisdiction: "state" as const,
            state: x.state,
            authority: l.authority,
            description: `Fee: ${describeFee(l.feeDetail)}. General state license required to operate in ${s.name}.`,
            ...draftSchedule(l),
            ...feeCost(l),
            reason: `${s.name} requires a general state business license`,
            url: l.url ?? s.revenue.url,
          };
        }),
  },
  {
    id: "state.sales-tax",
    description: "Sales tax registration and returns, including economic nexus",
    inputs: ["sellsTaxableGoods", "industry", "multistate", "californiaMarketplaceOnly"],
    when: (p) => salesStates(p).length > 0,
    items: (p) =>
      salesStates(p).flatMap(({ x, reason }): ItemDraft[] => {
        const s = info(x.state);
        const agency = s.salesTax.agency ?? s.revenue;
        if (x.state === "LA") {
          return louisianaSalesTax(x, reason, s);
        }
        if (x.state === "CA" && p.californiaMarketplaceOnly === undefined) {
          return [
            {
              ...CONDITIONAL,
              title: "Check California seller registration and sales tax duties",
              category: "registration",
              jurisdiction: "state",
              state: x.state,
              authority: agency.name,
              description:
                "A seller with only California sales covered by a registered marketplace facilitator generally does not register or file for those sales. Direct sales and other taxable activities may require a seller's permit or use-tax registration. Existing account holders should confirm filing or closure with CDTFA.",
              frequency: "once",
              reason,
              url: [CA_MARKETPLACE, ...s.links.salesTax],
            },
          ];
        }
        if (!s.salesTax.statewide) {
          return [
            {
              title: `${s.salesTax.permit} (${s.name})`,
              category: "registration" as const,
              jurisdiction: "state" as const,
              state: x.state,
              authority: agency.name,
              description: s.salesTax.alternative ?? "",
              frequency: "once" as const,
              reason,
              url: s.links.salesTax ?? agency.url,
            },
          ];
        }
        const local: ItemDraft[] =
          s.localSalesTax === "locally_administered"
            ? [
                {
                  title: `Register for locally administered sales tax (${s.name})`,
                  category: "registration" as const,
                  jurisdiction: "city" as const,
                  state: x.state,
                  authority: `${s.name} cities and counties that self-administer sales tax`,
                  description: `Many ${s.name} cities and counties administer and collect their own sales and use taxes separately from the state; sellers register and file with each jurisdiction where required.`,
                  rrule: "FREQ=YEARLY;BYMONTH=1,2,3,4,5,6,7,8,9,10,11,12",
                  anchor: "assigned",
                  cost: VARIES("Each city or county sets its own registration fee, if any."),
                  reason,
                  url: s.links.salesTax ?? s.revenue.url,
                },
              ]
            : [];
        return [
          {
            title: `${s.salesTax.permit} (${s.name})`,
            category: "permit" as const,
            jurisdiction: "state" as const,
            state: x.state,
            authority: agency.name,
            description: "Required before making taxable sales; register with the state tax agency.",
            frequency: "once" as const,
            ...feeCost({ feeDetail: s.salesTax.permitFee }),
            reason,
            url: s.links.salesTax ?? agency.url,
          },
          {
            title: `File sales tax returns and remit tax (${s.name})`,
            category: "payment" as const,
            jurisdiction: "state" as const,
            state: x.state,
            authority: agency.name,
            description:
              x.state === "CA"
                ? "Collect California sales or use tax as applicable and file on CDTFA’s assigned monthly, quarterly, quarterly-prepayment, fiscal-yearly or calendar-yearly schedule. Quarterly prepayment applies if CDTFA notifies you; generally make two prepayments in addition to the return. Most prepayments are due on the 24th of the following month, with special May–June timing. Applicable district tax is reported on the same state return."
                : `Collect sales tax from customers and remit on the filing frequency assigned by the state.${
                    s.localSalesTax === "state_administered"
                      ? " Local sales taxes are collected and remitted on the same state return; the rate depends on the delivery location."
                      : ""
                  }`,
            ...(x.state === "CA"
              ? { frequency: "ongoing" as const }
              : { rrule: "FREQ=YEARLY;BYMONTH=1,2,3,4,5,6,7,8,9,10,11,12", anchor: "assigned" as const }),
            ...penaltyOf(s.salesTax),
            cost: FREE("There is no fee to file; the tax is the amount the return reports."),
            deadline:
              x.state === "CA"
                ? "As assigned by CDTFA; check prepayment dates if notified"
                : "As assigned by the state (monthly, quarterly or yearly, by the amount of tax collected)",
            reason,
            url:
              x.state === "CA"
                ? [
                    "https://cdtfa.ca.gov/taxes-and-fees/sales-use-tax-returns-filing-dates.htm",
                    "https://cdtfa.ca.gov/services/make-a-prepayment.htm",
                  ]
                : (s.links.salesTax ?? agency.url),
          },
          ...local,
        ];
      }),
  },
  {
    id: "state.employer",
    description: "Unemployment insurance, withholding, new hires, workers' comp and paid leave",
    inputs: [
      "employeeCount",
      "annualPayroll",
      "industry",
      "multistate",
      "californiaQuarterlyWagesUsd",
      "californiaPayrollThresholdDate",
      "californiaPayrollRegistered",
    ],
    when: (p) => !!p.californiaPayrollRegistered || p.presence.some((x) => x.employeeCount > 0),
    items: (p) => {
      const states = p.presence.filter(
        (x) => x.employeeCount > 0 || (x.state === "CA" && p.californiaPayrollRegistered),
      );
      if (p.californiaPayrollRegistered && !states.some((x) => x.state === "CA")) {
        states.push({ state: "CA", home: false, hasProperty: false, employeeCount: 0 });
      }
      return states.flatMap((x) => employerItems(x, p));
    },
  },
  {
    id: "state.trade-name",
    description: "Assumed name / DBA registration at the level the state requires",
    inputs: ["usesTradeName", "entityType", "state", "county", "city", "californiaFictitiousNameFiledOn"],
    when: (p) => p.usesTradeName && info(p.state).dbaFiling !== "none",
    items: (p) => {
      const s = info(p.state);
      if (p.state === "CA") {
        const filed = p.californiaFictitiousNameFiledOn;
        const authority = p.county
          ? `${p.county.replace(/ county$/i, "")} County — County clerk`
          : "County clerk at the principal California place of business";
        return {
          title: filed
            ? "Renew the California fictitious business name statement"
            : "File a California fictitious business name statement",
          category: "registration",
          jurisdiction: "county",
          state: "CA",
          authority,
          description:
            "A for-profit business using a fictitious name generally files in the county of its principal place of business in California, not in every county where it operates. If filing is required but the business has no place of business in California, file in Sacramento County. The statement normally expires five years after filing; a qualifying change or abandonment can end it sooner.",
          frequency: "once",
          deadline: filed
            ? "Normally five years after filing, unless the statement expires sooner"
            : "Normally within 40 days after beginning to transact business under the name",
          ...(filed ? { due: { type: "date" as const, date: californiaFbnExpiry(filed) } } : {}),
          renewal:
            "Refile before the five-year expiration if you still use the name; check earlier expiration rules when facts change.",
          reason: "Business operates under a trade name",
          url: CA_FBN_SOURCES,
        };
      }
      const where = s.dbaFiling;
      // Registered entities (LLCs, corporations, LPs) register their assumed names with the state filing agency.
      const entityRegisters = isSeparateEntity(p) && !s.dbaEntitiesFileLocally;
      const state = entityRegisters || where === "state";
      const agency = s.dbaAuthority && !entityRegisters ? s.dbaAuthority : s.filing;
      const authority = state
        ? agency.name
        : where === "county"
          ? `${countyLabel(p.county, p.state)} — ${s.dbaOffice ?? "County clerk"} (${s.name})`
          : `${p.city} — ${s.dbaOffice ?? "Town clerk"} (${s.name})`;
      return {
        title: `Register assumed name / DBA with the ${authority}`,
        category: "registration" as const,
        jurisdiction: state
          ? ("state" as const)
          : where === "county"
            ? ("county" as const)
            : ("city" as const),
        state: p.state,
        authority,
        description: state
          ? `${s.name} registers assumed names at the state level.`
          : `${s.name} registers sole proprietors' and partnerships' assumed names at the ${where} level, in each ${where} where business is conducted.`,
        frequency: "once" as const,
        reason: "Business operates under a trade name",
        url: state ? (s.links.dba ?? agency.url) : s.local.url,
      };
    },
  },
];

export function salesStates(p: ResolvedProfile): { x: Presence; reason: string }[] {
  const out: { x: Presence; reason: string }[] = [];
  for (const x of p.presence) {
    if (x.state === "CA" && p.californiaMarketplaceOnly === true) {
      continue;
    }
    if (x.home) {
      if (p.sellsTaxableGoods || p.industry === "retail" || p.industry === "restaurant") {
        out.push({ x, reason: "Business sells taxable goods" });
      }
      continue;
    }
    const threshold = info(x.state).economicNexusUsd;
    const sales = x.salesUsd ?? 0;
    if (physical(x) && p.sellsTaxableGoods) {
      out.push({ x, reason: `Physical presence in ${x.state} and the business sells taxable goods` });
    } else if (
      threshold !== null &&
      (x.state === "LA"
        ? !physical(x) && sales > threshold
        : x.state === "CA"
          ? sales > threshold
          : sales >= threshold)
    ) {
      out.push({
        x,
        reason:
          x.state === "CA"
            ? `Reported sales exceed ${usd(threshold)}; verify combined California sales of tangible personal property by you and related persons in the current or previous calendar year`
            : `Sales of ${sales} into ${x.state} meet its economic nexus threshold of ${threshold}`,
      });
    } else if (threshold === null && sales > 0) {
      // No statewide sales tax; nothing to register for.
    }
  }
  return out;
}

// These California product rules apply to the California market, even without an in-state facility.
const californiaMarketDutyIds = new Set([
  "ca.packaging-producer-responsibility",
  "ca.expanded-polystyrene-foodware-sales",
  "ca.food-packaging-pfas-cookware-disclosure",
]);

const stateDutyPresence = (p: ResolvedProfile) =>
  p.presence.filter((x) => physical(x) || (x.state === "CA" && (x.salesUsd ?? 0) > 0));
/** These California reports can apply even to businesses with no physical California presence. */
function californiaRemoteDuty(p: ResolvedProfile) {
  const property = p.californiaUnclaimedPropertySchedule;
  return (
    (property !== undefined && property !== "none") ||
    p.hasCaliforniaNotifiableDataBreach === true ||
    p.californiaIndependentContractorReportRequired === true
  );
}

function dutyPlaces(p: ResolvedProfile): Presence[] {
  const states = stateDutyPresence(p);
  if (californiaRemoteDuty(p) && !states.some((x) => x.state === "CA")) {
    states.push({ state: "CA", home: false, hasProperty: false, employeeCount: 0 });
  }
  return states;
}

function californiaDutyFilter(it: { id: string }, x: Presence, p: ResolvedProfile): boolean {
  if (x.state !== "CA") {
    return true;
  }
  if (it.id === "ca.freelance-written-contract-check") {
    return physical(x) && p.californiaFreelanceContractTotalUsd === undefined;
  }
  if (it.id === "ca.independent-contractor-report-check") {
    return physical(x) && p.californiaIndependentContractorReportRequired === undefined;
  }
  if (physical(x)) {
    return true;
  }
  // On a synthetic California presence, don't ascribe additional workplace or contractor obligations.
  if (it.id === "ca.independent-contractor-report" || it.id === "ca.data-breach-notification") {
    return true;
  }
  return it.id !== "ca.unclaimed-property-report" && it.id.includes("unclaimed-property");
}

function employerRuleItems(x: Presence, p: ResolvedProfile) {
  const total = p.presence.reduce((count, at) => count + at.employeeCount, 0);
  return (EMPLOYER_ITEMS[x.state] ?? []).flatMap((it) => {
    const employeeCount =
      it.id === "ca.harassment-prevention-training"
        ? (p.californiaHarassmentCoveredWorkerCount ?? total)
        : it.id === "ca.job-posting-pay-scale"
          ? total
          : x.employeeCount;
    return applicable([it], { ...p, state: x.state, employeeCount, hasEmployees: true });
  });
}

export const extraStateRules: Rule[] = [
  {
    id: "state.duties",
    description:
      "State duties that apply to any business operating in the state, such as unclaimed property reporting (see data/duties/)",
    inputs: [
      "multistate",
      "employeeCount",
      "naics",
      "activities",
      "usesTradeName",
      "businessPropertyValueUsd",
      "largestContractorPaymentUsd",
      "industry",
      "foodService",
      "californiaUnclaimedPropertySchedule",
      "californiaFreelanceContractTotalUsd",
      "californiaIndependentContractorReportRequired",
      "hasCaliforniaNotifiableDataBreach",
    ],
    when: (p) => dutyPlaces(p).some((x) => (DUTY_ITEMS[x.state]?.length ?? 0) > 0),
    items: (p) =>
      dutyPlaces(p).flatMap((x) =>
        applicable(
          (DUTY_ITEMS[x.state] ?? []).filter((it) => {
            // A remote employee does not mean the business offers accommodations in Montana.
            if (it.id.startsWith("mt.lodging-") || it.id === "mt.public-accommodation-license") {
              return x.home || x.hasProperty;
            }
            if (
              it.id === "mt.unclaimed-property-report" ||
              it.id === "mt.unclaimed-property-life-insurance"
            ) {
              const lifeInsurer =
                p.naics?.startsWith("524113") === true || p.activities?.includes("life_insurance") === true;
              return (it.id === "mt.unclaimed-property-life-insurance") === lifeInsurer;
            }
            if (it.id === "mt.contractor-wc-check") {
              return x.home || x.hasProperty;
            }
            // A home-state trade name and a profile-wide equipment value are not state-by-state facts.
            if (it.id === "mt.assumed-name-renewal") {
              return x.home;
            }
            if (it.id.startsWith("mt.business-equipment-")) {
              return x.home && p.presence.length === 1;
            }
            return (
              californiaDutyFilter(it, x, p) ||
              (x.state === "CA" && (x.salesUsd ?? 0) > 0 && californiaMarketDutyIds.has(it.id))
            );
          }),
          {
            ...p,
            state: x.state,
            employeeCount: x.employeeCount,
            hasEmployees: x.employeeCount > 0,
          },
        ).map((it) => ({
          key: it.id,
          title: it.title,
          category: it.category,
          jurisdiction: "state" as const,
          state: x.state,
          authority: it.authority,
          description: it.description,
          ...draftSchedule(it),
          url: it.url ? [...it.url] : undefined,
          ...extras(it, undefined),
          reason: x.home
            ? `Business operates in ${x.state}`
            : physical(x)
              ? `Business has employees or property in ${x.state}`
              : (x.salesUsd ?? 0) > 0
                ? "Business reports sales into California"
                : "The reporting requirement applies to California",
        })),
      ),
  },
  {
    id: "state.employer-mandates",
    description:
      "State employer mandates that depend on headcount: retirement plan registration, E-Verify and harassment training (see data/employers/)",
    inputs: [
      "employeeCount",
      "activities",
      "multistate",
      "businessAgeYears",
      "californiaHarassmentCoveredWorkerCount",
      "hasAutomatedPayrollSystem",
      "hasQualifiedRetirementPlan",
    ],
    when: (p) => p.presence.some((x) => x.employeeCount > 0 && (EMPLOYER_ITEMS[x.state]?.length ?? 0) > 0),
    items: (p) =>
      p.presence
        .filter((x) => x.employeeCount > 0)
        .flatMap((x) =>
          employerRuleItems(x, p).map((it) => ({
            key: it.id,
            title: it.title,
            category: it.category,
            jurisdiction: "state" as const,
            state: x.state,
            authority: it.authority,
            description: it.description,
            ...draftSchedule(it),
            url: it.url ? [...it.url] : undefined,
            ...extras(it, undefined),
            reason: `${x.employeeCount} employees in ${x.state}`,
          })),
        ),
  },
  {
    id: "state.paid-sick-leave",
    description: "Statewide paid sick leave mandates",
    inputs: ["employeeCount", "multistate"],
    when: (p) => p.presence.some((x) => x.employeeCount > 0 && info(x.state).paidSickLeave !== null),
    items: (p) =>
      p.presence
        .filter(
          (x) =>
            x.employeeCount > 0 &&
            info(x.state).paidSickLeave &&
            x.employeeCount >= info(x.state).paidSickLeave!.minEmployees,
        )
        .map((x) => ({
          title: `Provide paid sick leave (${info(x.state).name})`,
          category: "recordkeeping" as const,
          jurisdiction: "state" as const,
          state: x.state,
          authority: info(x.state).labor.name,
          description: `${info(x.state).name} requires employers with ${info(x.state).paidSickLeave!.minEmployees}+ employees to provide paid sick leave, post notice and keep records.`,
          frequency: "ongoing" as const,
          cost: FREE("There is no fee; the cost is the paid leave employees earn."),
          reason: `${x.employeeCount} employees in ${x.state}, at or above the state's ${info(x.state).paidSickLeave!.minEmployees}-employee threshold`,
          url: info(x.state).links.laborPosters,
        })),
  },
  {
    id: "state.ca-llc-return",
    description: "California Form 568, separate from annual LLC tax and estimated fee",
    inputs: ["entityType", "llcTaxClassification", "state", "formationState", "multistate", "isFormed"],
    when: (p) =>
      p.isFormed &&
      isLlcSubtype(p) &&
      (p.taxTreatment === "sole_prop" || p.taxTreatment === "partnership") &&
      (p.formationState === "CA" || operating(p).some((x) => x.state === "CA")),
    items: () => ({
      title: "Check the California LLC return (Form 568)",
      category: "filing",
      jurisdiction: "state",
      state: "CA",
      authority: "California Franchise Tax Board",
      kind: "prompt",
      verificationLevel: "page_only",
      description:
        "An LLC classified as a partnership generally files Form 568 by the 15th day of the third month after its tax year ends. A disregarded single-member LLC generally files by the 15th day of the third month if its owner is a pass-through entity, or the fourth month for other owners, measured after the owner’s tax year ends. A weekend or holiday moves the deadline to the next business day. The return is separate from Form 3522 annual tax and any Form 3536 estimated fee.",
      rrule: "FREQ=YEARLY",
      anchor: "assigned",
      deadline: "Original due date depends on tax classification and the tax year-end",
      reason: "LLC registered or doing business in California",
      url: [
        "https://www.ftb.ca.gov/forms/2025/2025-568-booklet.html",
        "https://www.ftb.ca.gov/file/when-to-file/due-dates-business.html",
      ],
    }),
  },
  {
    id: "state.labor-posters",
    description: "State workplace notices",
    inputs: ["employeeCount", "multistate"],
    when: (p) => p.presence.some((x) => x.employeeCount > 0),
    items: (p) =>
      p.presence
        .filter((x) => x.employeeCount > 0)
        .map((x) => ({
          title: `Display required ${info(x.state).name} workplace notices`,
          category: "recordkeeping" as const,
          jurisdiction: "state" as const,
          state: x.state,
          authority: info(x.state).labor.name,
          description:
            "State minimum wage, unemployment insurance, workers' compensation and anti-discrimination notices must be posted where employees can see them.",
          frequency: "ongoing" as const,
          cost: FREE("The state labor agency provides the notices free."),
          ...penaltyOf({ penalty: info(x.state).penalties.laborPosters }),
          reason: `${x.employeeCount} employees in ${x.state}`,
          url: info(x.state).links.laborPosters,
        })),
  },
  {
    id: "state.professional-license",
    description: "State licensing board for the practiced profession",
    inputs: ["profession", "multistate"],
    when: (p) => !!p.profession && p.profession !== "other",
    items: (p) =>
      operating(p)
        .map((x) => ({ x, board: professionBoard(p.profession!, x.state) }))
        .filter((e): e is { x: Presence; board: BoardRef } => !!e.board)
        .map(({ x, board }) => ({
          title: `Hold and renew ${p.profession} licence with the ${board.name}`,
          category: "license" as const,
          jurisdiction: "state" as const,
          state: x.state,
          authority: board.name,
          description: `Individuals practising as a${/^[aeiou]/.test(p.profession!) ? "n" : ""} ${p.profession} in ${info(x.state).name} must hold an active licence from the state board and meet its renewal and continuing-education rules.`,
          frequency: "ongoing" as const,
          reason: `Business practises the ${p.profession} profession in ${x.state}`,
          url: board.url,
        })),
  },
  {
    id: "state.professional-entity",
    description: "Professional entity registration with the licensing board",
    inputs: ["entityType", "profession", "formationState"],
    when: (p) => isProfessionalEntity(p) && p.isFormed,
    items: (p) => {
      const s = info(p.formationState);
      const board =
        p.profession && p.profession !== "other"
          ? professionBoard(p.profession, p.formationState)
          : undefined;
      return {
        title: `Register the ${p.entityType === "pc" ? "professional corporation" : p.entityType === "llp" ? "LLP" : "PLLC"} with its licensing board${p.profession && p.profession !== "other" ? ` (${p.profession})` : ""}`,
        category: "license",
        jurisdiction: "state",
        state: p.formationState,
        authority: board
          ? `${board.name}; ${s.filing.name}`
          : `${s.name} licensing board for the profession; ${s.filing.name}`,
        description:
          "Professional entities must be owned by licensees and generally need a board-issued certificate of authorization, renewed periodically, in addition to the state filing.",
        rrule: "FREQ=YEARLY;INTERVAL=2",
        anchor: "license_issued",
        reason: `Entity type ${p.entityType} is a professional entity`,
        url: board?.url ?? s.links.formation,
      };
    },
  },
  {
    id: "state.benefit-report",
    description: "Annual benefit report for benefit corporations",
    inputs: ["entityType"],
    when: (p) => p.entityType === "benefit_corp" && p.isFormed,
    items: (p) => ({
      title: "Prepare and distribute annual benefit report",
      category: "filing",
      jurisdiction: "state",
      state: p.formationState,
      authority: info(p.formationState).filing.name,
      description:
        "Benefit corporations deliver an annual report assessing their public benefit performance against a third-party standard to shareholders and, in many states, file it with the state.",
      rrule: "FREQ=YEARLY;BYMONTHDAY=-1;X-MONTHS=4",
      anchor: "fiscal_year_end",
      reason: "Entity is a benefit corporation",
      url: info(p.formationState).links.formation,
    }),
  },
];
