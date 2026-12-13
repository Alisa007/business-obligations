/**
 * The allowed values of every enumerated field, written once. The TypeScript unions, the profile validator and the
 * web form are derived from these lists, and a test checks the JSON schemas against them.
 */

export const ENTITY_TYPES = [
  "sole_proprietorship",
  "partnership", // general partnership (no state registration)
  "llc",
  "pllc", // professional LLC
  "lp", // limited partnership
  "llp", // limited liability partnership
  "c_corp",
  "s_corp",
  "pc", // professional corporation
  "benefit_corp",
  "nonprofit",
] as const;

export const LLC_TAX_CLASSIFICATIONS = ["disregarded", "partnership", "s_corp", "c_corp"] as const;

export const INDUSTRIES = [
  "general",
  "retail",
  "restaurant",
  "construction",
  "healthcare",
  "real_estate",
  "professional_services",
  "transportation",
  "alcohol",
  "childcare",
  "cannabis",
] as const;

export const ALCOHOL_ACTIVITIES = ["manufacture", "import", "wholesale", "retail"] as const;
export const CANNABIS_ACTIVITIES = [
  "cultivation",
  "manufacturing",
  "retail",
  "distribution",
  "testing",
] as const;
export const PROFESSIONS = ["attorney", "cpa", "physician", "architect", "engineer", "other"] as const;

export const ITEM_CATEGORIES = [
  "license",
  "permit",
  "registration",
  "filing",
  "payment",
  "insurance",
  "recordkeeping",
] as const;
export const JURISDICTIONS = ["federal", "state", "county", "city"] as const;
export const FREQUENCIES = [
  "once",
  "annual",
  "biennial",
  "every_three_years",
  "every_five_years",
  "semiannual",
  "quarterly",
  "monthly",
  "per_event",
  "ongoing",
] as const;
export const FILING_METHODS = ["online", "mail", "in_person", "fax"] as const;

/** What kind of local obligation an item is, whatever its title or id calls it. */
export const OBLIGATION_TYPES = [
  "business_license",
  "building_permit",
  "encroachment_permit",
  "home_occupation",
  "certificate_of_occupancy",
  "property_tax_return",
  "lodging_tax",
  "hazardous_materials",
  "air_permit",
  "fire_permit",
  "food_permit",
  "weights_measures",
  "zoning",
  "sign_permit",
  "grading_permit",
  "demolition_permit",
  "trade_permit",
  "minimum_wage",
  "other",
] as const;

/**
 * How far an item was confirmed. Only `requirement` (the default) means an official page was read for the requirement
 * itself; `page_only` is a page about the topic, `listing` a state database entry, `link_only` a link that was never
 * read and `search_excerpt` a search result excerpt.
 */
export const VERIFICATION_LEVELS = [
  "requirement",
  "page_only",
  "listing",
  "link_only",
  "search_excerpt",
] as const;

/** Kinds of construction work a project can involve (`BusinessProfile.projectTypes`). */
export const PROJECT_TYPES = [
  "new_construction",
  "addition",
  "alteration",
  "demolition",
  "roofing",
  "electrical",
  "plumbing",
  "mechanical",
  "excavation",
] as const;

export const BUILDING_USES = ["residential", "child_care", "commercial", "industrial", "other"] as const;

/**
 * Named conditions an item can reference as `{ "group": "employees" }`. The first five are what the old `appliesTo`
 * tags meant; the rest are the California rules that used to be keyed on item ids. Each is a function of the
 * profile in `groups.ts`.
 */
/** What the data knows about a place beyond its rules. A condition reads one as the field `place.<name>`. */
export const PLACE_FACTS = [
  "incorporated",
  "ownHealthDepartment",
  "ownFireAuthority",
  "otherFireDistrict",
] as const;

export const CONDITION_GROUPS = [
  "employees",
  "sells_goods",
  "corporation",
  "unincorporated",
  "trade_name",
  "california_fixed_food",
  "california_home_food",
  "california_retail_without_naics",
] as const;
