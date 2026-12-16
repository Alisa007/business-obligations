import type {
  OBLIGATION_TYPES,
  PLACE_FACTS,
  VERIFICATION_LEVELS,
  PROJECT_TYPES,
  BUILDING_USES,
} from "./enums";
import type {
  ALCOHOL_ACTIVITIES,
  CANNABIS_ACTIVITIES,
  ENTITY_TYPES,
  FILING_METHODS,
  FREQUENCIES,
  INDUSTRIES,
  ITEM_CATEGORIES,
  JURISDICTIONS,
  LLC_TAX_CLASSIFICATIONS,
  PROFESSIONS,
} from "./enums";

export type EntityType = (typeof ENTITY_TYPES)[number];

export type Country = "US";

export type Profession = (typeof PROFESSIONS)[number];

/** Federal tax classification of an LLC (ignored for other entity types). */
export type LlcTaxClassification = (typeof LLC_TAX_CLASSIFICATIONS)[number];

export type Industry = (typeof INDUSTRIES)[number];

/** What the business does with alcohol; required when `industry` is "alcohol". */
export type AlcoholActivity = (typeof ALCOHOL_ACTIVITIES)[number];

/** What the business does with cannabis; required when `industry` is "cannabis". */
export type CannabisActivity = (typeof CANNABIS_ACTIVITIES)[number];

/** Commercial vehicle operations; required when `industry` is "transportation". */
export interface CommercialVehicles {
  /** Crosses state lines (or carries interstate cargo/passengers). */
  interstate: boolean;
  /**
   * Largest gross vehicle weight rating or combination weight, in pounds.
   *
   * @minimum 0
   */
  grossWeightLbs?: number;
  /**
   * Largest passenger capacity including the driver.
   *
   * @asType integer
   * @minimum 0
   */
  passengerCapacity?: number;
  /** Carries hazardous materials in placardable quantities. */
  carriesHazmat?: boolean;
  /** Passengers or cargo are carried for compensation. */
  forHire?: boolean;
}

/** Activity in a state other than the home state. */
export interface MultiStateActivity {
  /**
   * @ref stateCode
   */
  state: string;
  /**
   * @asType integer
   * @minimum 0
   */
  employeeCount?: number;
  /** Owns or leases real or tangible personal property there. */
  hasProperty?: boolean;
  /**
   * Annual sales of taxable goods into the state, in USD.
   *
   * @minimum 0
   */
  salesUsd?: number;
}

export interface BusinessProfile {
  /** Jurisdiction rule pack. Only "US" exists today; defaults to "US". */
  country?: Country;
  entityType: EntityType;
  /**
   * 5-digit ZIP of the principal place of business. Optional when `state` is given: the place is then named by
   * `city`, `county` and `state`, and the local authority names leave the ZIP out.
   *
   * @pattern ^\d{5}(-\d{4})?$
   */
  zip?: string;
  /**
   * City / town of the principal place of business (names the local licensing authority). Required except for the `"federal"` scope.
   *
   * @minLength 1
   */
  city?: string;
  /**
   * County of the principal place of business (names the county clerk / health department). Required except for the `"federal"` scope.
   *
   * @minLength 1
   */
  county?: string;
  /** The business address is outside incorporated municipal limits. Use an address-level determination, not a ZIP/postal city. */
  inUnincorporatedArea?: boolean;
  /**
   * Placer County transient occupancy tax collected in the prior fiscal year, not gross lodging revenue.
   *
   * @minimum 0
   */
  placerTotCollectedPriorFiscalYearUsd?: number;
  /**
   * ISO date of the most recent open California fictitious business name statement filing.
   *
   * @ref isoDate
   */
  californiaFictitiousNameFiledOn?: string;
  /**
   * Two-letter code. Optional when `zip` is given (derived from it); required without a ZIP.
   *
   * @ref stateCode
   */
  state?: string;
  /**
   * State of formation if different from the operating state (e.g. a Delaware LLC operating in TX).
   *
   * @ref stateCode
   */
  formationState?: string;
  /** Activity in other states: employees, property or sales. */
  multistate?: MultiStateActivity[];
  /** Federal tax classification of an LLC or PLLC. */
  llcTaxClassification?: LlcTaxClassification;
  /** Professional and benefit corporations: true when an S election is in effect. */
  sCorpElection?: boolean;
  /**
   * ISO date (YYYY-MM-DD) the entity was formed; enables anniversary-based due dates.
   *
   * @ref isoDate
   */
  formationDate?: string;
  /**
   * First California Secretary of State formation/registration date if not already given as domestic formationDate.
   *
   * @ref isoDate
   */
  californiaRegistrationDate?: string;
  /** Meets California FTB doing-business tests independently of physical presence; omit if not known. */
  californiaDoingBusiness?: boolean;
  /**
   * Start of the entity's first taxable year, not necessarily the date it registers in California.
   *
   * @ref isoDate
   */
  firstTaxYearStartDate?: string;
  /**
   * Form 568 California-source total income (including applicable cost of goods sold), not worldwide revenue.
   *
   * @minimum 0
   */
  californiaLlcTotalIncomeUsd?: number;
  /** All California retail sales are covered by registered marketplace facilitators; no separate California sales-tax activity. */
  californiaMarketplaceOnly?: boolean;
  /**
   * Wages paid by a commercial employer in California in the relevant calendar quarter.
   *
   * @minimum 0
   */
  californiaQuarterlyWagesUsd?: number;
  /**
   * Date within the quarter the commercial employer first paid over $100 of California wages.
   *
   * @ref isoDate
   */
  californiaPayrollThresholdDate?: string;
  /** Already has a California EDD employer payroll tax account. */
  californiaPayrollRegistered?: boolean;
  /**
   * Fiscal year-end month, 1–12. Defaults to 12 (calendar year).
   *
   * @asType integer
   * @minimum 1
   * @maximum 12
   */
  fiscalYearEndMonth?: number;
  /**
   * ISO date (YYYY-MM-DD) the business is dissolved or ceases operations, or the date the resolution to
   * dissolve is adopted. Adds the wind-down obligations (final returns, dissolution filing, withdrawals).
   *
   * @ref isoDate
   */
  dissolutionDate?: string;
  /** Defaults to true. Set false for a business that is still being set up. */
  isFormed?: boolean;
  /** Overrides what `naics` implies. Leave it out when you give a NAICS code. */
  industry?: Industry;
  alcoholActivity?: AlcoholActivity;
  cannabisActivity?: CannabisActivity;
  commercialVehicles?: CommercialVehicles;
  /**
   * Number of members (LLC) or partners (LP, LLP, partnership); used for per-member and per-partner fees.
   * Defaults to 1.
   *
   * @asType integer
   * @minimum 1
   */
  ownerCount?: number;
  /**
   * W-2 employees at the home location. Defaults to 0.
   *
   * @asType integer
   * @minimum 0
   */
  employeeCount?: number;
  /**
   * Employees regularly working 35+ hours per week. Defaults to `employeeCount` (all full-time).
   * Only some states' workers' compensation rules depend on hours (e.g. Michigan).
   *
   * @asType integer
   * @minimum 0
   */
  fullTimeEmployeeCount?: number;
  /**
   * Total annual gross wages paid to employees, USD. Defaults to 0.
   *
   * @minimum 0
   */
  annualPayroll?: number;
  /**
   * Taxable value of business personal property, USD. Defaults to 0.
   *
   * @minimum 0
   */
  businessPropertyValueUsd?: number;
  /**
   * Gross payroll for the relevant quarter, USD. Defaults to 0.
   *
   * @minimum 0
   */
  quarterlyPayrollUsd?: number;
  /**
   * Number of completed calendar years the business has operated. Defaults to 0.
   *
   * @minimum 0
   */
  businessAgeYears?: number;
  /** The business uses an automated payroll system. */
  hasAutomatedPayrollSystem?: boolean;
  /** The business sponsors a qualified retirement plan. */
  hasQualifiedRetirementPlan?: boolean;
  /**
   * Federal employment tax liability reported for the lookback period, USD. Omit for
   * new employers (monthly depositors). Over $50,000 means semiweekly deposits.
   *
   * @minimum 0
   */
  priorYearPayrollTaxLiability?: number;
  /**
   * Largest amount paid to any single independent contractor in the year, USD. Defaults to 0.
   *
   * @minimum 0
   */
  largestContractorPaymentUsd?: number;
  /** California reportable property status: none, general non-life-insurance schedule, or the separate life-insurance schedule. Omit if not confirmed. */
  californiaUnclaimedPropertySchedule?: "none" | "general" | "life_insurance";
  /**
   * Qualifying professional-services contract amount plus covered same-party contracts in the immediately preceding 120 days.
   *
   * @minimum 0
   */
  californiaFreelanceContractTotalUsd?: number;
  /** The service recipient has confirmed this contractor requires California EDD form DE 542. */
  californiaIndependentContractorReportRequired?: boolean;
  /** An incident has occurred that requires notification of affected California residents. */
  hasCaliforniaNotifiableDataBreach?: boolean;
  /**
   * Employer-wide count under California harassment-training rules, including countable nonemployees, when known.
   *
   * @asType integer
   * @minimum 0
   */
  californiaHarassmentCoveredWorkerCount?: number;
  sellsTaxableGoods?: boolean;
  /** Operated from the owner's residence. */
  homeBased?: boolean;
  /** Operates under a name different from the legal name. */
  usesTradeName?: boolean;
  /**
   * Licensed profession practiced through the business. Required for `pllc`, `pc`, `llp`
   * and the `professional_services` industry; use "other" for professions without a bundled board directory.
   */
  profession?: Profession;
  /** Federal tax-exempt status (501(c)) already granted. */
  hasTaxExemptStatus?: boolean;
  /**
   * Annual gross receipts, USD. Defaults to 0.
   *
   * @minimum 0
   */
  annualRevenue?: number;
  /**
   * Expected annual net income (profit) of the business, USD. Defaults to 0.
   *
   * @minimum 0
   */
  annualNetIncome?: number;
  /**
   * NAICS code (2 to 6 digits) of the main activity. The preferred way to say what the business does: it decides
   * `industry` (and the alcohol activity or profession where the code says so) unless those are given. The
   * `business-obligations/naics` subpath has the code list and a search.
   *
   * @pattern ^\d{2,6}$
   */
  naics?: string;
  /** Free-form activity tags (for example "demolition", "roofing") that rules may match. */
  activities?: string[];
  /**
   * Construction: total value of the project, USD.
   *
   * @minimum 0
   */
  projectValueUsd?: number;
  /**
   * Construction: acres of land disturbed. One or more triggers stormwater permit coverage.
   *
   * @minimum 0
   */
  disturbedAcres?: number;
  /** Construction: contractor license class or classification the business holds or needs. */
  licenseClass?: string;
  /**
   * Premises floor area in square feet (occupancy, signage and health permits).
   *
   * @minimum 0
   */
  floorAreaSqFt?: number;
  /** Construction: the kinds of work in the project. Adds permit, inspection and safety items for that work. */
  projectTypes?: (typeof PROJECT_TYPES)[number][];
  /**
   * Construction: year the building being worked on was built.
   *
   * @asType integer
   * @minimum 0
   */
  buildingYearBuilt?: number;
  /** Construction: how the building being worked on is used. */
  buildingUse?: (typeof BUILDING_USES)[number];
  /** Construction: the work disturbs painted surfaces. */
  disturbsPaint?: boolean;
  /** The business displays exterior signage. */
  hasSignage?: boolean;
  /**
   * The business prepares or serves food. Not needed for a restaurant (`industry`), a NAICS 722 code or the
   * `food_service` activity: those count as serving food already, and the resolved profile says so here.
   */
  foodService?: boolean;
}

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

import type { ChangeNotice, Due, FeeFields, StatedPenalty } from "./data/types";
import type { ScheduleAnchor } from "./rrule";
export type {
  ChangeNotice,
  Due,
  FeeAmount,
  FeeDetail,
  FeeFields,
  FeeTier,
  LateFee,
  Penalty,
  StatedPenalty,
} from "./data/types";

/** What kind of document a source is. Inferred from the URL unless a data file says otherwise. */
export type SourceKind = "statute" | "ordinance" | "agency_page" | "pdf" | "dataset";

/** One source an item's data comes from, with a retrieval date and a stable fallback copy. */
export interface SourceRef {
  url: string;
  kind: SourceKind;
  /** Date the source was last retrieved and read (the provenance's `checkedOn`). */
  retrievedOn?: string;
  /** Internet Archive link that resolves to the latest snapshot, for pages and PDFs that move or disappear. */
  /** Wayback Machine capture history. A snapshot may not exist. */
  archiveUrl: string;
}

/** A comparison of one profile field, for example `disturbedAcres >= 1` or `naics startsWith ["722"]`. */
export interface Applicability {
  /** Profile field the condition reads. */
  field: string;
  /** `in`: the field is one of the values (a list-valued field: any entry is). `startsWith`: a NAICS code starts with one of the prefixes. */
  op: ">=" | ">" | "<=" | "<" | "==" | "!=" | "in" | "startsWith";
  value: string | number | boolean | string[];
}

/**
 * When an item applies, as a tree: a comparison, a named group (`employees`, see `CONDITION_GROUPS`), or `all`, `any`
 * and `not` over other conditions. An item with no condition applies to every business.
 */
export type Condition =
  Applicability | { group: string } | { all: Condition[] } | { any: Condition[] } | { not: Condition };

export type FilingMethod = (typeof FILING_METHODS)[number];

export interface Provenance {
  /**
   * `checked`: confirmed against official pages on `checkedOn`; `compiled`: from public knowledge, not
   * individually checked; `unconfirmed`: reviewed but one or more underlying fields could not be confirmed.
   */
  confidence: "checked" | "compiled" | "unconfirmed";
  checkedOn?: string;
  /**
   * Date the bundled dataset this item comes from was compiled (the result's `dataVersion`). Set on every item, so
   * an item that was never individually checked still has an age.
   */
  compiledOn?: string;
  /** Date after which the item should be re-verified: one year after `checkedOn`, or after `compiledOn` when never checked. */
  reviewBy?: string;
  /** True when `reviewBy` is before the evaluation date: the data may be out of date. Applies to every item. */
  stale?: boolean;
  sources: string[];
  /** The same sources with kind, retrieval date and an archive link. */
  sourceDetails?: SourceRef[];
}

export type Jurisdiction = (typeof JURISDICTIONS)[number];

export type Frequency = (typeof FREQUENCIES)[number];

/** The frequencies a recurrence rule expresses. */
export type RecurringFrequency =
  "annual" | "biennial" | "every_three_years" | "every_five_years" | "semiannual" | "quarterly" | "monthly";

export interface ComplianceItem {
  id: string;
  /** Id of the rule that produced the item (`id` without the state, key and index suffixes). */
  ruleId: string;
  title: string;
  category: ItemCategory;
  jurisdiction: Jurisdiction;
  /** Issuing / receiving authority, e.g. "IRS" or "California Secretary of State". */
  authority: string;
  /** Two-letter state code for state/local items. */
  state?: string;
  description: string;
  frequency: Frequency;
  /** Human-readable deadline, e.g. "April 15". */
  deadline?: string;
  /** Machine-readable deadline rule, when one can be expressed. */
  due?: Due;
  /** Next due date (YYYY-MM-DD) on or after the evaluation date, when computable. */
  nextDue?: string;
  /**
   * How the deadline repeats, as an iCalendar (RFC 5545) recurrence rule such as
   * `FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=15`. Present for annual items with fixed dates; paste it into a calendar
   * app's custom repeat or an `RRULE:` line. `deadline` is the same thing as display text.
   */
  recurrence?: string;
  /** Structured fee; `unknown` means the amount still needs research. */
  cost: FeeFields & { currency: "USD" };
  /** Late-filing or late-payment penalty, when known. */
  penalty?: StatedPenalty & { currency: "USD" };
  /** Where this item's data comes from and how well it was checked. */
  provenance: Provenance;
  /** Changes to the rules behind this item that take effect after the evaluation date. */
  upcomingChanges?: ChangeNotice[];
  /** Why the engine returned this item. */
  reason: string;
  /** Official sources for this obligation. */
  url: string[];
  /** When the item applies, when that can be expressed as profile checks. */
  appliesWhen?: Condition;
  /**
   * When the item does not apply even if `appliesWhen` holds. The engine has already left out an item whose `unless`
   * the profile satisfies, so an item that comes back carries it only to say what would exempt the business.
   */
  unless?: Condition;
  /** Exemptions the profile cannot express, as text. Those it can express are in `unless`. */
  exemptions?: string[];
  /** Ids of items this one replaces (for example a local requirement that replaces a state default). */
  supersedes?: string[];
  /** Id of the item that takes precedence over this one when both are returned. */
  preemptedBy?: string;
  /**
   * Stable jurisdiction identifier: `US`, `US-TX`, `US-TX/county/travis` or `US-TX/city/austin`. Use it instead of
   * matching names, which collide across states.
   */
  jurisdictionId?: string;
  /** Two-digit FIPS code of the item's state. */
  stateFips?: string;
  /**
   * Census FIPS code of the item's county (5 digits) or city (7 digits, state + place). Present for the counties
   * and cities bundled in `data/`, when the Census name matches unambiguously.
   */
  fips?: string;
  /** For city items: whether the place is an incorporated municipality (false for unincorporated communities). */
  incorporated?: boolean;
  /** `prompt` when the item is something to check rather than a confirmed obligation. */
  kind?: "obligation" | "prompt";
  /** How far a city, county or industry item was confirmed, when less than the requirement itself. */
  verificationLevel?: (typeof VERIFICATION_LEVELS)[number];
  obligationType?: (typeof OBLIGATION_TYPES)[number];
  classification?: string;
  issuerLevel?: "district";
  /** Government form or filing name, e.g. "SS-4". */
  formId?: string;
  filingMethod?: FilingMethod[];
  /** Typical processing time, e.g. "Immediate online; about 4 weeks by mail". */
  processingTime?: string;
  /**
   * Calendar days an agency publishes for issuing this, when that can be longer than a planning allowance.
   * `planLaunch` stretches the step's phase to fit it. An estimate, not a deadline or a promise.
   */
  processingDays?: number;
  /** How and when the item is renewed, e.g. "Every two years before the license expiry date". */
  renewal?: string;
  /** Link that opens a pre-filled data-correction issue for this item. */
  feedbackUrl?: string;
}

export interface Presence {
  state: string;
  home: boolean;
  employeeCount: number;
  hasProperty: boolean;
  /** Annual taxable sales into the state; undefined for the home state (see `sellsTaxableGoods`). */
  salesUsd?: number;
}

export interface ResolvedProfile extends BusinessProfile {
  /** The facts the data holds about the city (`facts` of its entry); empty for a city with no entry. */
  place: Readonly<Partial<Record<(typeof PLACE_FACTS)[number], boolean>>>;
  country: Country;
  fiscalYearEndMonth: number;
  /** "" only for the federal scope when no place was given. */
  city: string;
  /** "" under the same condition as `city`. */
  county: string;
  /** Two-letter code; "" under the same condition as `city`. */
  state: string;
  /** "" under the same condition as `state`. */
  formationState: string;
  isFormed: boolean;
  industry: Industry;
  employeeCount: number;
  fullTimeEmployeeCount: number;
  ownerCount: number;
  annualPayroll: number;
  businessPropertyValueUsd: number;
  quarterlyPayrollUsd: number;
  businessAgeYears: number;
  hasAutomatedPayrollSystem: boolean;
  hasQualifiedRetirementPlan: boolean;
  largestContractorPaymentUsd: number;
  annualRevenue: number;
  annualNetIncome: number;
  sellsTaxableGoods: boolean;
  foodService: boolean;
  homeBased: boolean;
  usesTradeName: boolean;
  hasTaxExemptStatus: boolean;
  /** Home state first, then each other state with activity. */
  presence: Presence[];
  /** Effective federal tax treatment. */
  taxTreatment: "sole_prop" | "partnership" | "s_corp" | "c_corp" | "nonprofit";
}

/** A rule's output before the engine assigns an id and computes due dates. */
export type ItemDraft = Omit<
  ComplianceItem,
  "id" | "ruleId" | "nextDue" | "recurrence" | "frequency" | "due" | "cost" | "url" | "provenance"
> & {
  url?: string[];
  provenance?: Provenance;
  /** The engine supplies an unknown fee when a rule has no researched amount. */
  cost?: ComplianceItem["cost"];
  /** Distinguishes several items from one rule in the same state; becomes part of the id. */
  key?: string;
} & (
    | {
        /** What does not recur on a schedule. Anything that recurs is an `rrule`. */
        frequency: Exclude<Frequency, RecurringFrequency>;
        /** The date of a one-off obligation. */
        due?: Due;
      }
    | {
        /** The recurrence, as an iCalendar rule (see `parseRRule`); the engine derives `frequency` and `due`. */
        rrule: string;
        anchor?: ScheduleAnchor;
        /** Earliest occurrence of a profile-specific relative schedule. */
        dueNotBefore?: string;
      }
  );

export interface Rule {
  id: string;
  /** What the rule covers, for documentation and introspection. */
  description: string;
  /** Profile fields the rule reads. */
  inputs: (keyof BusinessProfile | "state")[];
  when: (p: ResolvedProfile) => boolean;
  items: (p: ResolvedProfile) => ItemDraft | ItemDraft[];
}
