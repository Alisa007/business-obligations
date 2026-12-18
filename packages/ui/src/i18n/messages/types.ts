import type { ComplianceItem, EntityType, LlcTaxClassification, Profession } from "business-obligations";
import type { DetailField } from "../../profile/choices";
import type { FieldError } from "../../profile/validation";

export type Locale = "en" | "es";

type Frequency = ComplianceItem["frequency"];
type Jurisdiction = ComplianceItem["jurisdiction"];
type FilingMethod = NonNullable<ComplianceItem["filingMethod"]>[number];
type Operator = ">=" | ">" | "<=" | "<" | "==" | "!=" | "in" | "startsWith";

/**
 * Every piece of interface text the components show. Text that comes from the data (titles, descriptions, reasons,
 * deadlines) is not here: translate it with `localizePlan` / `localize` from `business-obligations` first.
 */
export interface Messages {
  // Launch plan
  fileFormation: string;
  readyToOperate: string;
  progress: string;
  savedInBrowser: string;
  knownFees: string;
  recurringFees: string;
  noKnownFees: string;
  oneTime: string;
  perYear: (amount: string) => string;
  done: string;
  after: string;
  /** What makes a legal deadline apply: the reason it applies and, when the rule has one, its schedule. */
  triggeredBy: (reason: string, schedule?: string) => string;
  /** Opens a step's less urgent information. */
  doneWhenLabel: string;
  doneWhen: Record<ComplianceItem["category"], string>;
  goTo: (site: string) => string;
  stepDetails: string;
  /** A due date where there is little room. */
  dueShort: (date: string) => string;
  /** "in 55 days from Dec 11, 2026": a relative distance together with the date it is counted from. */
  fromDate: (relative: string, date: string) => string;
  // Chips
  fee: (amount: string) => string;
  phaseDays: (days: number) => string;
  takes: string;
  planMap: string;
  nextStep: string;
  unconfirmedFees: (count: number) => string;
  noConfirmedFees: string;
  whatYouNeed: string;
  doneSteps: (count: number) => string;
  noFee: string;
  feeVaries: string;
  feeNotConfirmed: string;
  checked: (date?: string) => string;
  partlyUnconfirmed: string;
  notIndividuallyChecked: string;
  reviewOverdue: string;
  // Filters and list
  clearFilters: string;
  searchObligations: string;
  all: string;
  noMatch: string;
  searchSteps: string;
  /** Names of the item types (`license`, `filing`...), for the category filter. */
  categories: Record<ComplianceItem["category"], string>;
  filterLabels: {
    level: string;
    category: string;
    frequency: string;
    authority: string;
    allCategories: string;
    allFrequencies: string;
    allAuthorities: string;
  };
  // Details
  feeLabel: string;
  notListed: string;
  whyItApplies: string;
  replacedBy: string;
  appliesWhen: string;
  yes: string;
  no: string;
  /** Heading of the section of items that apply only if something not yet known turns out a certain way. */
  dateNote: string;
  showConditional: (count: number) => string;
  conditionalHeading: string;
  dateGroups: {
    overdue: string;
    soon: string;
    later: string;
    undated: string;
    event: string;
    ongoing: string;
  };
  conditionalNote: string;
  /** The chip on such an item: `condition` is like "number of employees: 1, 2". */
  appliesIf: (condition: string) => string;
  exceptions: string;
  unless: string;
  authority: string;
  howToFile: string;
  form: (id: string) => string;
  renewal: string;
  ifLate: string;
  sources: string;
  pdf: string;
  archivedCopy: string;
  data: string;
  checkedAgainst: (date: string) => string;
  compiledFrom: (date?: string) => string;
  reviewOverdueSince: (date: string) => string;
  reviewDueBy: (date: string) => string;
  seeAnError: string;
  reportIt: string;
  // Words for enum values
  jurisdictions: Record<Jurisdiction, string>;
  frequencies: Record<Frequency, string>;
  filingMethods: Record<FilingMethod, string>;
  operators: Record<Operator, string>;
  /** Names of the profile fields that an "applies when" condition can read; unknown fields are shown as they are. */
  fields: Record<string, string>;
  /** What each named group of businesses in an "applies when" condition says, by group name. */
  groups: Record<string, string>;
  /** The words that join the parts of a condition: "or" between alternatives, "not" in front of an exclusion. */
  conditionWords: { or: string; not: string };
  /** What a condition that is only "more than 0" says instead of the number, for fields where that is a plain fact. */
  hasAny: Record<string, string>;
  /** What a yes/no condition says as a plain statement, by field, instead of "field: yes"; other fields keep "field: yes". */
  flags: Partial<Record<string, { yes: string; no: string }>>;
  // Location summary
  summary: {
    /** Heading of the summary of the smallest place chosen: `place` is its name. */
    heading: (place: string) => string;
    /** What the data says about a city or county's own rules. */
    status: Record<"rules" | "none" | "unverified", string>;
    checkedOn: (date: string) => string;
    localItems: string;
    noLocalItems: string;
    salesTaxPermit: string;
    agencies: string;
    agencyRoles: Record<"filing" | "revenue" | "labor", string>;
    sources: string;
    /** Above the first few of a place's own items. */
    localRules: string;
    moreRules: (more: number) => string;
    /** The card above the launch plan. */
    plan: {
      stepsDone: (done: number, total: number) => string;
    };
    /** The card above the list of obligations. */
    obligations: {
      count: (total: number) => string;
      next: string;
      noneDated: string;
      dueSoon: (count: number) => string;
      /** How much of the data was checked against official pages: `total` obligations, `checked` of them. */
      checked: (checked: number, total: number) => string;
    };
  };
  // Calendar
  calendar: {
    download: string;
    /** Shown instead of a file when there is nothing to put in it. */
    nothingToDownload: string;
    /** Shown in place of the list when no deadline has a date. */
    none: string;
    /** Heading of the items the calendar cannot place. */
    undated: string;
    oneTime: string;
    seeRule: string;
    /** Name the calendar app shows for the downloaded calendar. */
    name: string;
  };
  // Theme
  theme: {
    label: string;
    /** `current` is the name of the setting in use, for example "Dark". */
    toggle: (current: string) => string;
    preferences: Record<"system" | "light" | "dark", string>;
  };
  // The whole form (ProfileForm)
  profileForm: {
    business: string;
    zip: string;
    zipPlaceholder: string;
    zipUnknown: string;
    profession: string;
    professionPlaceholder: string;
    professions: Record<Profession, string>;
    size: string;
    owners: string;
    ownersPlaceholder: string;
    fullTime: string;
    fullTimePlaceholder: string;
    money: string;
    /** Example amounts shown as the placeholder of each amount field. */
    examples: Record<"payroll" | "revenue" | "netIncome" | "contractor" | "priorTax", string>;
    payroll: string;
    revenue: string;
    netIncome: string;
    contractor: string;
    priorTax: string;
    tax: string;
    fiscalMonth: string;
    calendarYear: string;
    llcTax: string;
    notSure: string;
    llcTaxClassifications: Record<LlcTaxClassification, string>;
    notFormed: string;
    formationDate: string;
    dates: string;
    selectDate: string;
    /** Accessible name of a "?" next to a label: `about(label)` is "More about …". */
    about: (label: string) => string;
    /** What a field is for, shown in a tooltip next to its (short) label. */
    hints: Record<
      | "industry"
      | "owners"
      | "fullTime"
      | "payroll"
      | "revenue"
      | "netIncome"
      | "contractor"
      | "priorTax"
      | "fiscalMonth"
      | "llcTax"
      | "formationDate",
      string
    >;
    clearDate: string;
    previousMonth: string;
    nextMonth: string;
    previousYear: string;
    nextYear: string;
  };
  // Business details (TypeField, IndustryField, EmployeesField, DetailsField)
  profile: {
    entityType: string;
    /** Shown in the business type field when none is chosen. */
    entityTypePlaceholder: string;
    industry: string;
    industryPlaceholder: string;
    /** Under the industry field when no code is chosen. */
    industryEmpty: string;
    /** Under the industry field for a code with no title in the list. */
    industryCode: (code: string) => string;
    /** In the list of the industry field when a word matches nothing. */
    industryNone: string;
    /** Label of the button that empties the industry field. */
    clear: string;
    /** The three states of a yes/no detail, shown beside it. */
    answers: { yes: string; no: string; unanswered: string };
    /** What is wrong with a field, shown in red under it. */
    errors: Record<FieldError, string>;
    employees: string;
    details: string;
    entityTypes: Record<EntityType, string>;
    detailLabels: Record<DetailField, string>;
  };
}
