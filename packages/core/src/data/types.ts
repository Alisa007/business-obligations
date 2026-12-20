import type { OBLIGATION_TYPES, PLACE_FACTS, VERIFICATION_LEVELS } from "../enums";
import type { Condition, FilingMethod, Frequency, ItemCategory } from "../types";
import type { ScheduleFields } from "../rrule";
export interface Agency {
  name: string;
  url: string[];
}

export interface FixedDue {
  type: "fixed";
  month: number;
  day: number;
  /** Move a Saturday or Sunday fixed date to Monday when the rule explicitly says so. */
  weekendRollForward?: true;
  /** Only odd or even calendar years (biennial filings). */
  parity?: "odd" | "even";
  /** Biennial cycle anchored to the formation year or the year after it. */
  cycleFrom?: "formation_year" | "year_after_formation";
}

export interface AnniversaryDue {
  type: "anniversary";
  point: "start_of_month" | "end_of_month" | "date";
}

export interface MultiDue {
  type: "multi";
  dates: ReadonlyArray<{ month: number; day: number }>;
  /** Only the date in the calendar quarter that contains the formation month applies. */
  quarterOf?: "formation";
  weekendRollForward?: true;
}

/** A single absolute date, e.g. a final-return deadline derived from a dissolution date. */
export interface DateDue {
  type: "date";
  /** ISO date (YYYY-MM-DD). */
  date: string;
}

/**
 * A due date counted from a reference date instead of fixed on the calendar: the anniversary of a license (a renewal is
 * due when the license expires, one year after it was issued), the last day of the month after it, thirty days after it,
 * the 15th day of the 4th month of the tax year, and so on. It is exact: given the reference date the rule says which
 * day. The reference date comes from the business, not from the data, so without it there is no date to show yet.
 */
export interface RelativeDue {
  type: "relative";
  /**
   * What the date is counted from. `formation`, `license_issued` (the date the license or permit was issued, or last
   * renewed), `fiscal_year_start` and `fiscal_year_end` are dates of the business. `announced` is a date the agency
   * publishes each year (the EEOC's filing window) and `assigned` one it sets for each taxpayer (a sales tax filing
   * frequency and its due dates): they have no rule to write, and the item says whose they are.
   */
  from: "formation" | "license_issued" | "fiscal_year_start" | "fiscal_year_end" | "announced" | "assigned";
  /** Months after the reference date's month; 0 or omitted is the same month. */
  monthsAfter?: number;
  /** Day of that month, 1 to 31, or -1 for its last day. Omitted: the reference date's own day (its anniversary). */
  day?: number;
  /** Days after the day that results, for "within 30 days of expiry". */
  daysAfter?: number;
  /** First permissible occurrence date for a profile-specific schedule. */
  notBefore?: string;
}

export type Due = FixedDue | AnniversaryDue | MultiDue | DateDue | RelativeDue;

/** Structured threshold and rate for a gross-receipts, margin or franchise-style entity tax. */
export interface EntityTaxDetail {
  kind: "gross_receipts" | "margin";
  /** Revenue (USD) at or below which no tax is due. */
  thresholdUsd: number;
  /** Percentage rate applied above the threshold (or to margin). Omitted when it varies by industry. */
  rate?: number;
  /** Fixed amount added once the threshold is exceeded, USD. */
  baseUsd?: number;
  summary: string;
  source: string;
  checkedOn: string;
}

export interface StateLinks {
  /** How to form an entity with the filing office. */
  formation: string[];
  /** Annual, biennial or periodic report filing or renewal. */
  annualReport: string[];
  /** Employer registration for unemployment insurance. */
  uiRegistration: string[];
  /** Employer registration for state income tax withholding. */
  withholding: string[];
  /** Sales and use tax permit or license registration. */
  salesTax: string[];
  /** Corporate income, franchise or gross-receipts tax. */
  entityTax: string[];
  /** The state's required workplace posters and notices. */
  laborPosters: string[];
  /** Trade name / DBA registration, where it is filed with the state (see `dbaFiling`). */
  dba: string[];
}

export interface UnemploymentInfo {
  /** Annual wages per employee subject to the tax, USD. */
  wageBase: number;
  /** Lowest and highest experience-rated contribution rate, percent. */
  minRate: number;
  maxRate: number;
  /** Rate for new employers, percent; null when it depends on the employer's industry average. */
  newEmployerRate: number | null;
  note?: string;
  /** Calendar year of the wage base. The federal dataset supplies the default; a dated state change can override it. */
  year: number;
  /** Primary state source for an effective-dated update, rather than the default federal table. */
  parametersSource?: { url: string; checkedOn: string };
  /** Use the assigned rate when the update does not establish a single current rate estimate. */
  assignedRateOnly?: boolean;
}

interface FeeNote {
  /** Qualifier shown in parentheses after the generated text. It must not repeat the numbers. */
  note?: string;
}

/** A fee that is not a choice between schedules: what each basis carries is what it needs and no more. */
export type FeeAmount = FeeNote &
  (
    | { basis: "free" }
    | {
        basis: "flat";
        amount: number;
        /** The fee when filed online or on paper, where it differs from `amount`. */
        online?: number;
        paper?: number;
        min?: number;
        max?: number;
        /** The fee is waived when the filing is on time. */
        waived?: boolean;
        /** The amount is an estimate that could not be confirmed against the statute or schedule. */
        estimate?: boolean;
      }
    | {
        basis: "per_partner" | "per_member";
        /** Charge per partner or member. */
        perUnit: number;
        /** The base amount, charged before `perUnit` applies. */
        amount?: number;
        /** Units covered by the base `amount` before `perUnit` applies (per_member). */
        freeUnits?: number;
        min?: number;
        max?: number;
        estimate?: boolean;
      }
    | {
        basis: "percent";
        /** Percentage rate, e.g. 2.7 for 2.7%. */
        rate: number;
        /** Cap on the amount the rate applies to, per employee or per period. */
        base?: number;
        min?: number;
        max?: number;
        estimate?: boolean;
      }
    | {
        basis: "varies";
        /** The fixed part every applicant pays, on top of what varies. Cost totals count it; the rest stays unknown. */
        amount?: number;
        min?: number;
        max?: number;
        estimate?: boolean;
      }
  );

/**
 * Every field a fee can carry, all optional: the shape of an item's `cost` in a result and of what `describeFee` reads,
 * which any `FeeDetail` fits. Data is written as a `FeeDetail`, where each basis has only its own fields.
 */
export interface FeeFields {
  basis: FeeDetail["basis"];
  amount?: number;
  online?: number;
  paper?: number;
  rate?: number;
  base?: number;
  perUnit?: number;
  freeUnits?: number;
  min?: number;
  max?: number;
  waived?: boolean;
  estimate?: boolean;
  note?: string;
  tiers?: FeeTier[];
}

/** A fee amount selected by profile conditions inside a tiered fee. */
export type FeeTier = FeeAmount & {
  label: string;
  /** The tier applies when the profile satisfies this; a tier with no condition is the fallback. */
  when?: Condition;
};

/**
 * Machine-readable fee, one shape per `basis`. `free` is nothing to pay; `varies` depends on facts the data cannot
 * know; `tiered` picks among `tiers` by profile; `unknown` is not yet researched.
 */
export type FeeDetail =
  FeeAmount | (FeeNote & { basis: "tiered"; tiers: FeeTier[] }) | (FeeNote & { basis: "unknown" });

/** Legacy flat penalty fields retained for callers that only need a fixed amount. */
export interface LateFee {
  amount: number;
  /** Additional interest or penalty as a percentage per month. */
  percentPerMonth?: number;
  /** When the fee applies or what makes it special; omitted when it would only say "late fee". */
  note?: string;
}

interface PenaltyQualifiers {
  /** Additional interest or penalty as a percentage per month. */
  percentPerMonth?: number;
  /** When the penalty applies or what makes it special. */
  note?: string;
}

/**
 * The penalty for missing the obligation, written on every item. `free` means the government states no penalty;
 * `unknown` means it has not been researched yet; `not_stated` means the government says a penalty applies but its
 * published sources give no amount (a `note` says where this was checked).
 */
export type StatedPenalty =
  | ({ basis: "flat"; amount: number } & PenaltyQualifiers)
  | ({ basis: "percent"; rate: number; base?: number; min?: number; max?: number } & PenaltyQualifiers)
  | ({ basis: "per_item"; perUnit: number; min?: number; max?: number } & PenaltyQualifiers)
  | ({ basis: "range"; min: number; max?: number } & PenaltyQualifiers)
  | { basis: "schedule"; note: string };
export type Penalty = StatedPenalty | { basis: "free" | "unknown" } | { basis: "not_stated"; note?: string };

/** The `penalty` of an item from its data, when there is a stated amount. */
export function statedPenalty(p: Penalty): StatedPenalty | undefined {
  return p.basis === "free" || p.basis === "unknown" || p.basis === "not_stated"
    ? undefined
    : (p as StatedPenalty);
}

export interface ReportRule {
  /** Derived from `rrule` when there is one. */
  frequency?: "annual" | "biennial" | "every_three_years" | "every_five_years" | "periodic";
  /** The fee. The display text ("$30 online ($45 paper)") is generated from it; see `describeFee`. */
  feeDetail: FeeDetail;
  penalty: Penalty;
  /**
   * The schedule as an iCalendar recurrence rule, e.g. `FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=15` (see `rrule.ts`). When
   * present, `frequency` and `due` are derived from it and must be left out, and `deadline` is generated unless
   * it adds detail the rule cannot (such as a grace period).
   */
  rrule?: string;
  /** Start of a cycle longer than a year: an ISO date, `formation_year` or `year_after_formation`. */
  anchor?: string;
  /** Human-readable deadline; generated from `rrule` when omitted. Only for what the rule cannot say. */
  deadline?: string;
  /** Qualifier appended in parentheses to the generated deadline ("calendar-year filers"). */
  deadlineNote?: string;
  /** The day a filing window opens; the closing day is the rrule's date. */
  opens?: { month: number; day: number };
  /** Overrides the default "File annual report" title. */
  title?: string;
  /** Machine-readable form of `deadline` for data without an `rrule`. */
  due?: Due;
}

export interface WcTrigger {
  minEmployees: number;
  /** Alternative trigger: annual payroll at or above this amount makes coverage mandatory. */
  orAnnualPayroll?: number;
  /** Alternative trigger: this many full-time (35+ hour) employees makes coverage mandatory (MI). */
  orFullTimeEmployees?: number;
  /** Payroll that must be exceeded in addition to the employee count (KS). */
  andAnnualPayrollOver?: number;
  /** Payroll that must be reached (at or above) in addition to the employee count (SC). */
  andAnnualPayrollAtLeast?: number;
  /** Lower employee threshold in construction. */
  constructionMinEmployees?: number;
  /** Coverage is elective for private employers (TX). */
  elective?: boolean;
}

export type DbaFiling = "state" | "county" | "town" | "none";

export interface IndustryAuthorities {
  /** State general-contractor licensing/registration authority; null = no statewide license. */
  contractor: string | null;
  realEstate: string;
  alcohol: string;
  childCare: string;
  /** Health facility licensing authority. */
  health: string;
}

export interface StateInfo {
  code: string;
  name: string;
  /** Agency where entities are formed/registered and reports are filed. */
  filing: Required<Agency>;
  /** Primary tax agency (income/franchise, and sales tax unless `salesTax.agency` is set). */
  revenue: Required<Agency>;
  /** Unemployment insurance agency. */
  labor: Required<Agency>;
  workersComp: {
    agency: string;
    /** Human-readable threshold. */
    threshold: string;
    /** Coverage must be bought from an exclusive state fund. */
    stateFund: boolean;
    trigger: WcTrigger;
  };
  /** Penalties for missing common state employer duties; `{ "basis": "unknown" }` until researched. */
  penalties: {
    /** Late unemployment insurance wage report or contribution payment. */
    unemployment: Penalty;
    /** Failing to report a new hire. */
    newHire: Penalty;
    /** Failing to display required workplace notices. */
    laborPosters: Penalty;
    /** Failing to carry required workers' compensation coverage. */
    workersComp: Penalty;
  };
  /** Periodic report required of LLCs formed in the state; null = none. */
  llcReport: ReportRule | null;
  /** Periodic report required of corporations and nonprofits formed in the state; null = none. */
  corpReport: ReportRule | null;
  /** Report for limited partnerships when it differs from the LLC report; null = none, absent = same as LLC. */
  lpReport?: ReportRule | null;
  /** Report for limited liability partnerships when it differs from the LLC report; null = none, absent = same as LLC. */
  llpReport?: ReportRule | null;
  /** LLCs taxed as corporations must file the corporate report even though plain LLCs do not (SC). */
  llcReportAppliesWhenTaxedAsCorp: boolean;
  /** Entity-level income / franchise / gross-receipts taxes. */
  entityTax: string;
  /** State levies wage withholding (individual income tax on wages). */
  wageWithholding: boolean;
  salesTax: {
    statewide: boolean;
    /** Name of the permit/registration (statewide) or of the nearest equivalent. */
    permit: string;
    /** The fee for the permit or registration; `{ "basis": "unknown" }` until researched. */
    permitFee: FeeDetail;
    agency: Required<Agency> | null;
    /** For states without a statewide sales tax: what applies instead. */
    alternative: string | null;
    /** The penalty for a late sales tax return; `{ "basis": "unknown" }` until researched. */
    penalty: Penalty;
  };
  /** General state-level business license, where one exists. */
  businessLicense:
    | ({
        title: string;
        authority: string;
        /** Page for the license (replaces a separate link entry). */
        url?: string[];
        feeDetail: FeeDetail;
      } & ScheduleFields)
    | null;
  /** Mandatory state paid-leave / disability program with employer duties. */
  paidLeave: { title: string; agency: string; description: string; minEmployees: number } | null;
  /** Statewide paid sick leave mandate. */
  paidSickLeave: { minEmployees: number; note?: string } | null;
  /** Typical general local licensing in the state. */
  local: { title: string; authority: string; description: string; url: string[] };
  /** Post-formation newspaper publication requirement for LLCs. */
  llcPublication: string | null;
  /** Annual sales into the state at which a remote seller must register; null = no statewide sales tax. */
  economicNexusUsd: number | null;
  /** State cannabis licensing regime. */
  cannabis: {
    status: "adult_use" | "medical_only" | "cbd_only";
    regulator: string | null;
    note?: string;
  };
  /**
   * Specific agency pages (not home pages) for the obligations the rules cite. `withholding` and `salesTax`
   * are present only where the state has a wage-withholding or statewide sales tax regime.
   */
  links: StateLinks;
  /** Threshold and rate of the state's gross-receipts or margin tax, where it has one. */
  entityTaxDetail: EntityTaxDetail | null;
  /** State unemployment insurance (SUI) employer tax parameters. */
  unemployment: UnemploymentInfo;
  /** Who administers local (city/county) sales taxes. */
  localSalesTax: "locally_administered" | "state_administered" | "none";
  /** Where a sole proprietor's trade name / DBA is registered; "none" when no filing is required. */
  dbaFiling: DbaFiling;
  /**
   * True when registered entities (LLCs, corporations) also file assumed names at the county or town level
   * (California, Connecticut, Georgia, Massachusetts, Nevada, North Carolina) instead of with the state.
   */
  dbaEntitiesFileLocally: boolean;
  /** Name of the county/town office when `dbaFiling` is county or town. */
  dbaOffice?: string;
  /** State agency taking trade names when it is not the entity filing agency. */
  dbaAuthority?: Required<Agency>;
  industry: IndustryAuthorities;
  verification: {
    checkedOn: string;
    scope: string;
    sources: string[];
    /** Dotted field paths that could not be confirmed against an official source. */
    unconfirmed: string[];
    /** Whether the DBA filing level was confirmed. */
    dba: "checked" | "unconfirmed";
  };
}

/** One city- or county-level obligation. */
export interface LocalItem {
  id: string;
  title: string;
  category: ItemCategory;
  authority: string;
  description: string;
  /** Derived from `rrule` when there is one. */
  frequency?:
    | "once"
    | "annual"
    | "biennial"
    | "every_three_years"
    | "every_five_years"
    | "quarterly"
    | "monthly"
    | "per_event"
    | "ongoing";
  /** The schedule as an iCalendar recurrence rule (see `ReportRule.rrule`). */
  rrule?: string;
  /** Start of a cycle longer than a year (see `ReportRule.anchor`). */
  anchor?: string;
  /** Human-readable deadline; generated from `rrule` when omitted. Only for what the rule cannot say. */
  deadline?: string;
  /** Qualifier appended in parentheses to the generated deadline ("calendar-year filers"). */
  deadlineNote?: string;
  /** The day a filing window opens; the closing day is the rrule's date. */
  opens?: { month: number; day: number };
  /** Machine-readable form of `deadline` for data without an `rrule`. */
  due?: Due;
  url?: string[];
  /** Level of government that issues the item when it is not the state (industry items only); defaults to `state`. */
  jurisdiction?: "city" | "county";
  /** Date (YYYY-MM-DD) this item was checked against its official page; overrides the entry's `checkedOn`. */
  checkedOn?: string;
  /**
   * When the item applies: a tree of profile comparisons, named groups and `all` / `any` / `not` (see `Condition`).
   * An item without one applies to every business at its place.
   */
  appliesWhen?: Condition;
  /**
   * When the item does not apply even though `appliesWhen` holds: the same kind of condition tree. The engine drops the
   * item when it is satisfied, and the UI words it as "Does not apply if ...". Use `exemptions` for the exemptions
   * the profile cannot express.
   */
  unless?: Condition;
  /** Situations in which the item does not apply even when it otherwise would, as text (see `unless` for conditions). */
  exemptions?: string[];
  /**
   * Items this one replaces, by item id (for example `state.annual-report:TX`) or by rule id (every item of that
   * rule). The replaced items come back marked `preemptedBy` this item.
   */
  supersedes?: string[];
  /** Id or rule id of an item that takes precedence over this one when both apply. */
  preemptedBy?: string;
  obligationType?: (typeof OBLIGATION_TYPES)[number];
  /** County requirement limited to addresses outside incorporated municipal limits. */
  requiresUnincorporatedLocation?: boolean;
  /** How far the item was confirmed; `requirement` when omitted. */
  verificationLevel?: (typeof VERIFICATION_LEVELS)[number];
  /** A verified rule may still need a prompt when its applicability cannot be determined from the profile. */
  kind?: "prompt";
  /** License classification, for example the CSLB class "C-10". */
  classification?: string;
  /** Set when a special district, not the city or county, issues the item. */
  issuerLevel?: "district";
  /** Government form or filing name. */
  formId?: string;
  filingMethod?: FilingMethod[];
  processingTime?: string;
  /** The agency's published time to issue, in calendar days, and who it applies to. Needs an official source. */
  processing?: { days: number; appliesWhen?: Condition };
  /** How the item is renewed, when that is more specific than `frequency`. */
  renewal?: string;
  /** The government fee, when the item has one with a known basis; it becomes the item's `cost` (see `FeeDetail`). */
  feeDetail: FeeDetail;
  /** The penalty for missing the obligation; `{ "basis": "unknown" }` until researched (see `Penalty`). */
  penalty: Penalty;
}

/**
 * A county-level rule seed: every business obligation a county (or parish, borough) imposes, such as licenses and taxes,
 * lodging occupancy taxes, business personal property returns and clerk filings.
 */
export interface CountyJurisdiction {
  /** Obligation types an official source says the place does not require. */
  notRequired?: Array<(typeof OBLIGATION_TYPES)[number]>;
  state: string;
  /** County name as the ZIP data spells it, without "County" (for example "Los Angeles", "Miami-Dade"). */
  county: string;
  /** Other names that resolve to this county. */
  aliases?: string[];
  /**
   * `rules` (default), `none` (every kind of county-level obligation was checked and there is none) or `unverified`
   * (nothing confirmed, or only some kinds checked; the note says which).
   */
  status: "rules" | "none" | "unverified";
  /** Date (YYYY-MM-DD) the entry was last checked against the county's official pages. */
  checkedOn?: string;
  /** Official page, or pages, backing a `none` status. */
  sourceUrl?: string[];
  note?: string;
  items: LocalItem[];
}

/** A city-level rule seed. */
export interface LocalJurisdiction {
  /** Obligation types an official source says the place does not require. */
  notRequired?: Array<(typeof OBLIGATION_TYPES)[number]>;
  state: string;
  city: string;
  /** Counties the city lies in (informational). */
  counties: string[];
  /** Other names that resolve to this jurisdiction (e.g. NYC boroughs). */
  aliases?: string[];
  /**
   * `rules` (default): the city levies its own taxes, licenses or permits listed in `items`.
   * `none`: checked, and the city has no general business license or tax of its own (`items` is empty);
   * the state's regime and the generic local rules still apply.
   * `unverified`: researched, but no official city page confirmed either way (`items` is empty).
   */
  status: "rules" | "none" | "unverified";
  /** True facts about the place that conditions can test (`place.<name>`); see `PLACE_FACTS`. */
  facts?: Partial<Record<(typeof PLACE_FACTS)[number], boolean>>;
  /** Date (YYYY-MM-DD) the entry was last checked against the city's official pages. */
  checkedOn: string;
  /** Official page, or pages, backing a `none` status. */
  sourceUrl?: string[];
  /** Short explanation shown to maintainers (for example what the city does require instead). */
  note?: string;
  items: LocalItem[];
}

/** What a rule change is about. */
export type ChangeKind =
  "fee" | "deadline" | "requirement" | "repeal" | "threshold" | "enforcement" | "other";

/**
 * A dated change to the rules. Past changes are informational (the bundled data already reflects them).
 * Enacted changes with `patches` and a future `effective` date are applied to the state data when the
 * evaluation date reaches `effective`.
 */
export interface RuleChange {
  id: string;
  /** Date the change takes effect (YYYY-MM-DD). */
  effective: string;
  announced?: string;
  /** Only enacted changes are applied; proposed changes are reported as upcoming. */
  status: "enacted" | "proposed";
  kind: ChangeKind;
  summary: string;
  scope: {
    country?: "US";
    state?: string;
    /** Rule-id prefixes the change affects; matches item ids such as `state.annual-report:PA`. */
    rules?: string[];
  };
  /** Dotted paths into the state's data (`StateInfo`) and the value in force from `effective`. */
  patches?: Array<{ path: string; value: unknown }>;
  source?: string;
}

/** The subset of a change attached to items and results. */
export type ChangeNotice = Pick<RuleChange, "id" | "effective" | "status" | "kind" | "summary" | "source">;

/** City and county seeds to register with `registerLocalData`, as exported by `business-obligations/local/*`. */
export interface LocalData {
  cities: LocalJurisdiction[];
  counties: CountyJurisdiction[];
}
