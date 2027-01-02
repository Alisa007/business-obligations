import { azPartnershipAuthority, azPartnershipFiling, azPartnershipForms } from "./arizona-partnerships";
import { satisfies } from "../applicability";
import { californiaNonprofit } from "./state-california-nonprofit";
import { CA_FTB_NEXUS, caEntityTaxReason, californiaEntityTax } from "./state-california-entity-tax";
import { capitalized, ENTITY_NAMES } from "../entity-names";
import { californiaFictitiousName } from "./state-california-fictitious-name";
import { californiaIndustryWageChecks } from "./state-california-industry-wages";
import { caNonresidentWithholding, employerItems } from "./state-employer";
import { formationFeeDetails } from "./state-formation-fees";
import { louisianaIncomeReturns, louisianaSalesTax } from "./state-louisiana";
import {
  addExplicitOregonLodgingPresence,
  hasExplicitOregonLodgingRole,
  isOregonLodgingAuditDuty,
} from "./oregon-lodging-audit";
import { addExplicitOregonTaxPresence, explicitlyOregonTax, isOregonTaxAuditDuty } from "./oregon-tax-audit";
import { oregonForeignReport, oregonNonprofitFee, oregonStateChecks } from "./oregon-state-checks";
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
import type { EntityTaxDetail, FeeAmount, FeeTier, ReportRule } from "../data/types";
import {
  hasStaff,
  isCorpLike,
  isLlcLike,
  isLlcSubtype,
  isNonprofit,
  isPhysical,
  isProfessionalEntity,
  isSeparateEntity,
  isSoleProprietorship,
  isUnincorporated,
  sellsGoods,
} from "../entity";
// The workplace notices and sick-leave pages are the Department of Industrial Relations', not the EDD's.
const CA_DIR = "California Department of Industrial Relations";
/** Employees or property in the state. */
const physical = isPhysical;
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
    if (s.llcReport === null && s.llcReportAppliesWhenTaxedAsCorp && !isUnincorporated(p)) {
      return "corpReport";
    }
    return "llcReport";
  }
  return "corpReport";
};
const reportFor = (p: ResolvedProfile, state: string): ReportRule | null => {
  const report = info(state)[reportKey(p, state)] ?? null;
  if (!report) {
    return null;
  }
  const tier =
    report.feeDetail.basis === "tiered" && report.feeDetail.tiers.find((t) => satisfies(t.when, p));
  const penalty =
    state === "AZ" && p.entityType === "nonprofit" ? { basis: "free" as const } : report.penalty;
  if (!tier) {
    return { ...report, penalty };
  }
  const feeDetail: FeeAmount & Partial<Pick<FeeTier, "label" | "when">> = { ...tier };
  delete feeDetail.label;
  delete feeDetail.when;
  return { ...report, feeDetail, penalty };
};
const FREE = (note: string) => ({ basis: "free" as const, amount: 0, currency: "USD" as const, note });
const VARIES = (note: string) => ({ basis: "varies" as const, currency: "USD" as const, note });
const CONDITIONAL = { kind: "prompt", verificationLevel: "page_only" } as const;
const CA_MARKETPLACE = "https://cdtfa.ca.gov/formspubs/pub51/getting-started-and-filing-your-return.htm";
const CA_SOS_STATEMENT = "https://www.sos.ca.gov/business-programs/business-entities/statements";
const CA_SOS_STATEMENT_ACCESS =
  "To file a California Statement of Information online, first establish User Access for the entity in bizfile Online. Since August 1, 2026, the filing option is visible only after access is set up.";
const caRegistration = (p: ResolvedProfile) =>
  p.californiaRegistrationDate ?? (p.formationState === "CA" ? p.formationDate : undefined);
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
  californiaNonprofit,
  {
    id: "state.formation",
    description: "Formation filing for entities not yet formed",
    inputs: ["isFormed", "entityType", "formationState"],
    when: (p) => !p.isFormed && isSeparateEntity(p),
    items: (p) => {
      const s = info(p.formationState);
      const az = azPartnershipFiling(p.formationState, p);
      const authority = az ? azPartnershipAuthority : s.filing.name;
      return {
        title: `File formation documents with the ${authority}`,
        category: "filing",
        jurisdiction: "state",
        state: p.formationState,
        authority,
        description:
          az && p.entityType === "llp"
            ? "Statement of qualification for a limited liability partnership."
            : isLlcSubtype(p)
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
        ...(az ? { url: [azPartnershipForms] } : formationFeeDetails(p, s.links.formation)),
      };
    },
  },
  {
    id: "state.registered-agent",
    description: "Registered agent in the formation state and each operating state",
    inputs: ["entityType", "formationState", "multistate"],
    when: isSeparateEntity,
    items: (p) =>
      registeredIn(p).flatMap((code) => {
        const domestic = code === p.formationState;
        // A foreign LP may elect a private agent; Arizona's Secretary of State is the statutory fallback.
        if (code === "AZ" && !domestic && p.entityType === "lp") {
          return [];
        }
        const item = registeredAgent(
          code,
          domestic
            ? `${capitalized(ENTITY_NAMES[p.entityType])} formed in ${code}`
            : `Foreign registration in ${code} requires a local registered agent`,
        );
        return azPartnershipFiling(code, p)
          ? {
              ...item,
              authority: azPartnershipAuthority,
              description:
                "Maintain the Arizona agent for service of process listed with the Secretary of State.",
              url: [azPartnershipForms],
            }
          : item;
      }),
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
          const az = azPartnershipFiling(code, p);
          return {
            title: `Register as a foreign ${isLlcLike(p) ? "LLC" : "entity"} in ${s.name}`,
            category: "registration" as const,
            jurisdiction: "state" as const,
            state: code,
            authority: az ? azPartnershipAuthority : s.filing.name,
            description: az
              ? p.entityType === "lp"
                ? "File the foreign limited partnership registration. A separate Arizona agent is optional; the Secretary of State is the statutory fallback for service of process."
                : "File the statement of foreign qualification and list the Arizona agent for service of process."
              : "Certificate of Authority / Foreign Registration, with a certificate of good standing from the formation state, required to do business here.",
            frequency: "once" as const,
            reason: `Formed in ${p.formationState} with employees or property in ${code}`,
            url: az ? [azPartnershipForms] : s.links.formation,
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
      (isLlcSubtype(p) || (isCorpLike(p) && !isNonprofit(p))) &&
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
          "The initial filing is separate from the recurring Statement of Information. For a business formed elsewhere, count from its first California registration, not its formation elsewhere. " +
          CA_SOS_STATEMENT_ACCESS,
        frequency: "once",
        deadline: "Within 90 days of initial California formation or registration",
        ...(date ? { due: { type: "date", date: addDays(date, 90) } } : {}),
        cost: { basis: "flat", amount: isLlcSubtype(p) ? 20 : 25, currency: "USD" },
        reason: "A California LLC or stock corporation, or an equivalent entity registering in California",
        url: [
          `https://www.sos.ca.gov/business-programs/business-entities/forms/${isLlcSubtype(p) ? "limited-liability-companies" : "corporations"}-statement-information`,
          CA_SOS_STATEMENT,
        ],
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
          const azLlp = code === "AZ" && p.entityType === "llp";
          const foreign = code !== p.formationState;
          if (code === "OR" && foreign && p.entityType !== "llp") {
            return oregonForeignReport(p);
          }
          const schedule = resolveSchedule(r);
          return {
            title: `${r.title ?? (schedule.frequency === "annual" ? "File Annual Report" : schedule.frequency === "biennial" ? "File Biennial Report" : "File Periodic Report")} (${s.name}${foreign ? ", foreign entity" : ""})`,
            category: "filing" as const,
            jurisdiction: "state" as const,
            state: code,
            authority: azLlp ? "Arizona Secretary of State" : s.filing.name,
            description:
              `Fee: ${describeFee(r.feeDetail)}. Required to keep the entity in good standing.` +
              (code === "CA" && r.title === "File Statement of Information"
                ? ` ${CA_SOS_STATEMENT_ACCESS}`
                : ""),
            ...draftSchedule(r),
            ...feeCost(r),
            ...(code === "OR" && p.entityType === "nonprofit" ? oregonNonprofitFee : {}),
            ...penaltyOf(r),
            reason: foreign
              ? `Registered as a foreign ${ENTITY_NAMES[p.entityType]} in ${code}`
              : `${capitalized(ENTITY_NAMES[p.entityType])} formed in ${code}`,
            url: azLlp
              ? ["https://azsos.gov/business/partnerships/partnership-forms"]
              : code === "CA" && r.title === "File Statement of Information"
                ? [...new Set([...s.links.annualReport, CA_SOS_STATEMENT])]
                : s.links.annualReport,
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
    when: (p) => p.isFormed && !isSoleProprietorship(p),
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
            description:
              x.state === "OR"
                ? "Check Oregon corporation income or excise tax and use the filing instructions for your tax treatment. Corporate Activity Tax is a separate obligation."
                : s.entityTaxDetail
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
            url:
              x.state === "CA"
                ? [...s.links.entityTax, CA_FTB_NEXUS]
                : x.state === "OR"
                  ? ["https://www.oregon.gov/dor/programs/businesses/pages/corp-requirements.aspx"]
                  : s.links.entityTax,
          },
        ];
      });
    },
  },
  californiaEntityTax,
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
              url: s.links.salesTax,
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
                  url: s.links.salesTax,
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
            description:
              x.state === "CA"
                ? "Register with CDTFA before making taxable sales. A permit is generally required for each California site where you customarily negotiate sales with customers. If buying a business, obtain your own permit and request tax and fee clearance before closing; the old permit does not transfer."
                : "Required before making taxable sales; register with the state tax agency.",
            frequency: "once" as const,
            ...feeCost({ feeDetail: s.salesTax.permitFee }),
            reason,
            url:
              x.state === "CA"
                ? [
                    ...s.links.salesTax,
                    "https://cdtfa.ca.gov/lawguides/vol1/sutr/1699.html",
                    "https://cdtfa.ca.gov/services/permits-licenses.htm",
                  ]
                : s.links.salesTax,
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
                : s.links.salesTax,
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
    when: (p) => !!p.californiaPayrollRegistered || p.presence.some((x) => hasStaff(x)),
    items: (p) => {
      const states = p.presence.filter(
        (x) => hasStaff(x) || (x.state === "CA" && p.californiaPayrollRegistered),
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
        return californiaFictitiousName(p);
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
        url: state ? s.links.dba : s.local.url,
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
      if (sellsGoods(p)) {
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
  "ca.digital-software-tax",
  "ca.battery-embedded-fee",
  "ca.textile-producer-stewardship",
  "ca.lead-acid-battery-fee",
  "ca.mattress-retailer-stewardship",
  "ca.paint-retailer-stewardship",
  "ca.carpet-retailer-stewardship",
  "ca.new-tire-retail-fee",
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
  return addExplicitOregonLodgingPresence(addExplicitOregonTaxPresence(states, p), p);
}
const homeOnlyCA = /^ca\.(?:weights-measures-|bar-|(?:salon|body-art|pawn|notary|cfm|garment|dre)-audit-)/;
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
    return x.home || !homeOnlyCA.test(it.id);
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
    return applicable([it], { ...p, state: x.state, employeeCount });
  });
}

export const extraStateRules: Rule[] = [
  oregonStateChecks,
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
            if (x.state === "OR" && isOregonLodgingAuditDuty(it.id)) {
              return x.home || x.hasProperty || hasExplicitOregonLodgingRole(p);
            }
            if (x.state === "OR" && !physical(x)) {
              return explicitlyOregonTax(p) && isOregonTaxAuditDuty(it.id);
            }
            // A remote employee does not mean the business offers accommodations in Montana.
            if (it.id.startsWith("mt.lodging-") || it.id === "mt.public-accommodation-license") {
              return x.home || x.hasProperty;
            }
            if (
              it.id === "mt.unclaimed-property-report" ||
              it.id === "mt.unclaimed-property-life-insurance"
            ) {
              const lifeInsurer =
                p.naics?.startsWith("524113") === true || p.activities?.includes("life-insurance") === true;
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
          },
        ).map((it) => ({
          key: it.id,
          title: it.title,
          category: it.category,
          jurisdiction: "state" as const,
          state: x.state,
          authority: it.authority,
          description: it.description,
          ...draftSchedule(
            it.id === "wa.unclaimed-property-report" &&
              (p.naics?.startsWith("5241") || p.activities?.includes("life-insurance"))
              ? { ...it, rrule: "FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=30" }
              : it,
          ),
          url: it.url ? [...it.url] : undefined,
          ...extras(it, undefined),
          reason: x.home
            ? `Business operates in ${x.state}`
            : physical(x)
              ? `Business has employees or property in ${x.state}`
              : (x.salesUsd ?? 0) > 0
                ? "Business reports sales into California"
                : x.state === "OR"
                  ? "Check the location and activity"
                  : "The reporting requirement applies to California",
        })),
      ),
  },
  {
    id: "state.employer-mandates",
    description:
      "State employer mandates such as retirement plan registration, E-Verify and worker protections (see data/employers/)",
    inputs: [
      "employeeCount",
      "activities",
      "naics",
      "multistate",
      "businessAgeYears",
      "californiaHarassmentCoveredWorkerCount",
      "hasAutomatedPayrollSystem",
      "hasQualifiedRetirementPlan",
    ],
    when: (p) => p.presence.some((x) => hasStaff(x) && (EMPLOYER_ITEMS[x.state]?.length ?? 0) > 0),
    items: (p) =>
      p.presence
        .filter((x) => hasStaff(x))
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
    when: (p) => p.presence.some((x) => hasStaff(x) && info(x.state).paidSickLeave !== null),
    items: (p) =>
      p.presence
        .filter(
          (x) =>
            hasStaff(x) &&
            info(x.state).paidSickLeave &&
            (x.state === "OR" || x.employeeCount >= info(x.state).paidSickLeave!.minEmployees),
        )
        .map((x) => ({
          title:
            x.state === "OR"
              ? "Provide Oregon protected sick time"
              : `Provide paid sick leave (${info(x.state).name})`,
          category: "recordkeeping" as const,
          jurisdiction: "state" as const,
          state: x.state,
          authority:
            x.state === "CA"
              ? CA_DIR
              : x.state === "OR"
                ? "Oregon Bureau of Labor and Industries"
                : info(x.state).labor.name,
          description:
            x.state === "CA"
              ? "Generally, California employees qualify after working for the same employer in California for at least 30 days within a year and may use leave beginning on their 90th day of employment. Allow at least 40 hours or five days of paid sick leave per year, whichever is greater. Follow the accrual or frontloading rules, post the notice, show available leave on wage statements or a separate writing, and check for more protective local rules."
              : x.state === "WA"
                ? "Accrue at least one hour of paid sick leave per 40 hours worked, including overtime; carry over unused balances of up to 40 hours. Pay normal hourly compensation and give required notices. Allow leave to prepare for or participate in a judicial or administrative immigration proceeding involving the employee or their family. Only request verification after more than three consecutive scheduled workdays of absence, subject to the state’s safeguards. Accept a written employee statement without immigration-status details."
                : x.state === "OR"
                  ? "Provide protected Oregon sick time, paid at 10 or more Oregon employees, or six or more if the employer has a Portland location. Smaller employers provide unpaid protected time. Allow qualifying blood donation and report the balance at least quarterly."
                  : `${info(x.state).name} requires employers with ${info(x.state).paidSickLeave!.minEmployees}+ employees to provide paid sick leave, post notice and keep records.`,
          frequency: "ongoing" as const,
          cost:
            x.state === "OR"
              ? undefined
              : FREE("There is no fee; the cost is the paid leave employees earn."),
          reason:
            x.state === "OR"
              ? "Has employees working in Oregon"
              : `${x.employeeCount} employees in ${x.state}, at or above the state's ${info(x.state).paidSickLeave!.minEmployees}-employee threshold`,
          url:
            x.state === "CA"
              ? ["https://www.dir.ca.gov/dlse/paid_sick_leave.htm"]
              : x.state === "WA"
                ? [
                    "https://www.lni.wa.gov/workers-rights/leave/paid-sick-leave/paid-sick-leave-minimum-requirements",
                  ]
                : x.state === "OR"
                  ? ["https://www.oregon.gov/boli/workers/pages/sick-time.aspx"]
                  : info(x.state).links.laborPosters,
        })),
  },

  californiaIndustryWageChecks,
  caNonresidentWithholding,
  {
    id: "state.ca-llc-return",
    description: "California Form 568, separate from annual LLC tax and estimated fee",
    inputs: ["entityType", "llcTaxClassification", "state", "formationState", "multistate", "isFormed"],
    when: (p) =>
      p.isFormed &&
      isLlcSubtype(p) &&
      isUnincorporated(p) &&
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
        "An LLC classified as a partnership generally files Form 568 by the 15th day of the third month after its tax year ends. A disregarded single-member LLC generally files by the 15th day of the third month if its owner is a pass-through entity, or the fourth month for other owners, measured after the owner’s tax year ends. A weekend or holiday moves the deadline to the next business day. The return is separate from Form 3522 annual tax and any Form 3536 estimated fee. An eligible first taxable period of 15 days or less with no business conducted in California may not require a return, tax or fee for that period. Do not infer eligibility from the formation date alone.",
      rrule: "FREQ=YEARLY",
      anchor: "assigned",
      deadline: "Original due date depends on tax classification and the tax year-end",
      reason: "LLC registered or doing business in California",
      url: [
        "https://www.ftb.ca.gov/forms/2025/2025-568-booklet.html",
        "https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/2026/11.html",
        "https://www.ftb.ca.gov/file/when-to-file/due-dates-business.html",
      ],
    }),
  },
  {
    id: "state.labor-posters",
    description: "State workplace notices",
    inputs: ["employeeCount", "multistate"],
    when: (p) => p.presence.some((x) => hasStaff(x)),
    items: (p) =>
      p.presence
        .filter((x) => hasStaff(x))
        .map((x) => ({
          title: `Display required ${info(x.state).name} workplace notices`,
          category: "recordkeeping" as const,
          jurisdiction: "state" as const,
          state: x.state,
          authority: x.state === "CA" ? CA_DIR : info(x.state).labor.name,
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
        reason: `A ${ENTITY_NAMES[p.entityType]} is a professional entity`,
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
