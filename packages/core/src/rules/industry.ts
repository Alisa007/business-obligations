import { evaluationDate } from "../changes";
import { countyLabel } from "../jurisdiction";
import type { Rule } from "../types";
import { stateName } from "../states";
import { findCounty, industryAuthorities, stateInfo } from "../data";
import { INDUSTRY_ITEMS } from "../data/industries";
import { draftSchedule } from "../rrule";
import { matchedNaicsPrefix } from "../applicability";
import { applicable, extras } from "./local";
import {
  californiaFoodInputs,
  californiaHomeFood,
  californiaIndependentFoodOffice,
  isBerkeleyCityFoodLocation,
  matchesCaliforniaFixedFoodProfile,
  californiaLocalFoodRule,
  californiaHomeFoodRule,
  californiaCottageFoodSafetyRule,
  californiaMobileFoodChecks,
  californiaStormwaterLicenseRule,
} from "./california-permits";
import { californiaChildCareChecklist, isCaliforniaFamilyChildCareHome } from "./california-local-audit";

import { pennsylvaniaMunicipalFoodOffice, pennsylvaniaMunicipalFoodRule } from "./pennsylvania-food";
import {
  fixedMichiganRestaurantOffice,
  isMichiganCountyFoodLicense,
  michiganFixedExpiry,
  michiganFixedRestaurantCost,
  michiganFixedRestaurantPenalty,
  restaurantPermitOffice,
} from "./restaurant-permit-office";

const auth = industryAuthorities;

const statePermitLinks = (state: string) => stateInfo(state).local.url;

const californiaBarLicenseIds = new Set([
  "ca.calgold-automotive-repair-dealer-registration",
  "ca.calgold-smog-check-station-license-application",
  "ca.calgold-smog-check-inspector-and-or-smog-check-repair-technician-license",
]);

const californiaGarmentIds = new Set([
  "ca.calgold-garment-registration-certificate",
  "ca.calgold-new-garment-manufacturers-and-contractors",
]);

const isNewYorkPublicEventDuty = (id: string) => /^(?:ny\.mass-gathering-|ny\.public-function-)/.test(id);

const isNewYorkTemporaryResidenceDuty = (id: string) => id.startsWith("ny.temporary-residence-");

/** State industry items matched by NAICS or an explicit regulated activity (see data/industries/). */
const naicsLicences: Rule = {
  id: "industry.naics-licences",
  description: "State licenses, permits and registrations that depend on industry or regulated activity",
  inputs: [
    "naics",
    "industry",
    "state",
    "county",
    "employeeCount",
    "entityType",
    "usesTradeName",
    "sellsTaxableGoods",
    "activities",
    "homeBased",
  ],
  when: (p) =>
    applicable(INDUSTRY_ITEMS[p.state] ?? [], p).some(
      (it) =>
        p.naics ||
        it.id === "ca.alcohol-license" ||
        californiaBarLicenseIds.has(it.id) ||
        californiaGarmentIds.has(it.id) ||
        isNewYorkTemporaryResidenceDuty(it.id) ||
        isNewYorkPublicEventDuty(it.id),
    ),
  items: (p) =>
    applicable(INDUSTRY_ITEMS[p.state] ?? [], p)
      .filter(
        (it) =>
          p.naics ||
          it.id === "ca.alcohol-license" ||
          californiaBarLicenseIds.has(it.id) ||
          californiaGarmentIds.has(it.id) ||
          isNewYorkTemporaryResidenceDuty(it.id) ||
          isNewYorkPublicEventDuty(it.id),
      )
      .map((it) => ({
        title: it.title,
        category: it.category,
        jurisdiction: it.jurisdiction ?? ("state" as const),
        state: p.state,
        authority: it.authority,
        description: it.description,
        ...draftSchedule(it),
        url: it.url ? [...it.url] : undefined,
        ...extras(it, undefined, p),
        reason: isNewYorkPublicEventDuty(it.id)
          ? "The business reported a covered New York event or assembly role"
          : it.id === "ny.temporary-residence-eligibility-check"
            ? "The business reported a lodging activity or classification"
            : isNewYorkTemporaryResidenceDuty(it.id)
              ? "The business reported a confirmed covered New York temporary residence role"
              : it.id === "ca.alcohol-license"
                ? `Alcohol activity is ${p.alcoholActivity}`
                : californiaBarLicenseIds.has(it.id) &&
                    (!p.naics || !matchedNaicsPrefix(it.appliesWhen, p.naics))
                  ? "The business reported a covered automotive activity"
                  : californiaGarmentIds.has(it.id) &&
                      (!p.naics || !matchedNaicsPrefix(it.appliesWhen, p.naics))
                    ? "The business reported a covered garment activity"
                    : `The business's NAICS code ${p.naics} falls under ${matchedNaicsPrefix(it.appliesWhen, p.naics!) ?? p.naics!}`,
      })),
};

export const industryRules: Rule[] = [
  naicsLicences,
  pennsylvaniaMunicipalFoodRule,
  californiaLocalFoodRule,
  californiaHomeFoodRule,
  californiaCottageFoodSafetyRule,
  californiaMobileFoodChecks,
  californiaStormwaterLicenseRule,
  {
    id: "industry.food-service",
    description: "Food service permits",
    inputs: [
      "state",
      "city",
      "county",
      "industry",
      "naics",
      "foodService",
      "homeBased",
      "entityType",
      "activities",
      "inUnincorporatedArea",
    ],
    when: (p) => p.industry === "restaurant" && !californiaHomeFood(p),
    items: (p) => {
      const fixedMichiganOffice = fixedMichiganRestaurantOffice(p);
      const permitOffice = fixedMichiganOffice ?? restaurantPermitOffice(p);
      const hasMichiganCountyLicense =
        fixedMichiganOffice?.jurisdiction === "county" &&
        applicable(findCounty(p.state, p.county)?.items ?? [], p).some(
          (it) =>
            !it.requiresUnincorporatedLocation &&
            it.kind !== "prompt" &&
            (it.verificationLevel ?? "requirement") === "requirement" &&
            isMichiganCountyFoodLicense(it.id, p.county),
        );
      return p.state === "LA"
        ? [
            {
              title: "Obtain the Louisiana retail food permit before opening",
              category: "permit",
              jurisdiction: "state",
              state: "LA",
              authority: "Louisiana Department of Health",
              description:
                "Apply to the Office of Public Health for plan review and inspection before opening a restaurant. New plans and substantial renovations generally have a $100 standard review fee or $1,000 expedited review fee, separate from operating permit fees. A prior operator's permit is not transferable; use the state renewal instructions for the permit you receive.",
              frequency: "once",
              cost: { basis: "varies", currency: "USD" },
              url: [
                "https://ldh.la.gov/page/632",
                "https://ldh.la.gov/page/for-existing-businesses",
                "https://ldh.la.gov/assets/oph/center-phch/center-ph/tuber/louisianaadministrativecodetitle51publichealthsanitarycodejan2010.pdf#page=584",
              ],
              reason: "Industry is restaurant / food service",
            },
            {
              title: "Post the Louisiana food safety manager certificate when required",
              category: "license",
              jurisdiction: "state",
              state: "LA",
              authority: "Louisiana Department of Health",
              description:
                "A covered retail food establishment generally needs one owner, manager or employee with the Louisiana Department of Health food safety certificate posted at that location. This is separate from the training company's certificate or a food handler card. Check the state exemptions and use a separate certificate holder for each covered location.",
              frequency: "ongoing",
              cost: { basis: "flat", amount: 25, currency: "USD" },
              url: [
                "https://ldh.la.gov/page/food-safety-certification",
                "https://ldh.la.gov/assets/oph/Center-EH/sanitarian/retailfood/FSC-FAQs-8-2025.pdf",
              ],
              reason: "Industry is restaurant / food service",
            },
          ]
        : [
            ...(californiaIndependentFoodOffice(p) ||
            (isBerkeleyCityFoodLocation(p) && matchesCaliforniaFixedFoodProfile(p)) ||
            pennsylvaniaMunicipalFoodOffice(p) ||
            (p.state === "NY" &&
              (p.activities?.includes("ny-part7-1-confirmed-integrated-food-only") ||
                p.activities?.includes("ny-part7-1-confirmed-independent-food-vendor"))) ||
            hasMichiganCountyLicense
              ? []
              : [
                  {
                    title: "Obtain food service establishment / health permit",
                    category: "permit",
                    jurisdiction: permitOffice?.jurisdiction ?? "county",
                    state: p.state,
                    authority:
                      permitOffice?.authority ??
                      `${countyLabel(p.county, p.state)} health department (${stateName(p.state)})`,
                    description: "Plan review, inspection and operating permit for food service.",
                    cost: michiganFixedRestaurantCost(fixedMichiganOffice, p) ?? {
                      basis: "varies",
                      currency: "USD",
                      note: "The health department sets plan-review and permit fees by facility type and size.",
                    },
                    penalty: michiganFixedRestaurantPenalty(fixedMichiganOffice, p),
                    ...(permitOffice?.renewalRrule
                      ? { rrule: permitOffice.renewalRrule }
                      : fixedMichiganOffice
                        ? michiganFixedExpiry
                        : { rrule: "FREQ=YEARLY", anchor: "license_issued" as const }),
                    url: permitOffice?.url ?? statePermitLinks(p.state),
                    reason: "Industry is restaurant / food service",
                  } as const,
                ]),
            {
              title: "Ensure certified food protection manager on staff",
              category: "license",
              jurisdiction: "state",
              state: p.state,
              authority: auth(p.state).health,
              description:
                "Most jurisdictions require at least one certified food protection manager and food handler cards for staff.",
              frequency: "ongoing",
              cost: {
                basis: "varies",
                currency: "USD",
                note: "Course and exam prices are set by the training provider.",
              },
              url: statePermitLinks(p.state),
              reason: "Industry is restaurant / food service",
            },
          ];
    },
  },
  {
    id: "industry.construction",
    description: "Contractor licensing",
    inputs: ["industry", "state", "zip", "licenseClass", "naics"],
    when: (p) => p.industry === "construction" && !(p.state === "CA" && /^23[678]/.test(p.naics ?? "")),
    items: (p) =>
      p.state === "CA"
        ? {
            title: "Check your California contractor license and renewal status",
            category: "license",
            jurisdiction: "state",
            state: "CA",
            authority: "California Contractors State License Board",
            description:
              "Check which license classification you need before bidding or working. California active licenses renew every two years and renewed inactive licenses every four years. Use the expiration in your license record.",
            kind: "prompt",
            frequency: "ongoing",
            url: [
              "https://www.cslb.ca.gov/contractors/maintain_license/renew_license/general_renewal_information.aspx",
            ],
            reason: "Industry is construction",
          }
        : p.state === "LA" && (evaluationDate() ?? "2026-08-01") >= "2026-08-01"
          ? {
              title: "Check current Louisiana contractor classifications and insurance",
              category: "license",
              jurisdiction: "state",
              state: "LA",
              authority: "Louisiana State Licensing Board for Contractors",
              description:
                "Check the state classification for your project before bidding or performing work; commercial, residential, and home improvement have separate thresholds. From August 1, 2026, covered residential roofing jobs of $7,500 or more require the Residential Roofing or Residential Construction classification. Residential construction and its specialties, mold remediation and home improvement require at least $500,000 in liability insurance or qualifying trust-fund coverage. The latest rules also require appropriate licensing for covered water-well work. Check the current classification and license term rather than assuming a biennial renewal.",
              frequency: "once",
              kind: "prompt",
              verificationLevel: "page_only",
              cost: { basis: "varies", currency: "USD" },
              url: [
                "https://lslbc.louisiana.gov/rules-and-regulations/",
                "https://lslbc.louisiana.gov/wp-content/uploads/LSLBC_Memorandum_Statutory_Changes_July_13_2026_REVISED.pdf",
                "https://www.lslbc.louisiana.gov/types-of-licenses/",
              ],
              reason: "Industry is construction",
            }
          : {
              title: auth(p.state).contractor
                ? `Obtain contractor license or registration (${stateName(p.state)})`
                : `Obtain local/trade contractor licenses (${stateName(p.state)} has no statewide general contractor license)`,
              category: "license",
              jurisdiction: auth(p.state).contractor ? "state" : "city",
              state: p.state,
              authority:
                auth(p.state).contractor ??
                `${p.city} building department and state trade boards (${stateName(p.state)})`,
              description:
                "Contractors generally need a license or registration, bonding and proof of insurance; thresholds and classifications vary." +
                (p.licenseClass ? ` Classification requested: ${p.licenseClass}.` : ""),
              rrule: "FREQ=YEARLY;INTERVAL=2",
              anchor: "license_issued",
              cost: {
                basis: "varies",
                currency: "USD",
                note: "License, exam, bond and insurance costs depend on the classification and the licensing board.",
              },
              url: statePermitLinks(p.state),
              // Florida s. 163.211, F.S. (ch. 2021-214): occupational licensing is preempted to the state, so cities and
              // counties cannot license scopes outside the Construction Industry Licensing Board's categories.
              ...(p.state === "FL"
                ? {
                    exemptions: [
                      "Cities and counties cannot require their own license for work outside the state contractor categories, such as painting, flooring, cabinetry, interior remodeling or handyman work (s. 163.211 and s. 489.117(4)(a), Florida Statutes)",
                    ],
                  }
                : {}),
              reason: "Industry is construction",
            },
  },
  {
    id: "industry.construction-stormwater",
    description: "NPDES construction stormwater permit coverage",
    inputs: ["industry", "disturbedAcres", "state"],
    when: (p) => p.industry === "construction" && (p.disturbedAcres ?? 0) >= 1,
    items: (p) => ({
      title: "Obtain construction stormwater permit coverage (NPDES CGP) and prepare a SWPPP",
      category: "permit",
      jurisdiction: "state",
      state: p.state,
      authority: `EPA or the ${stateName(p.state)} NPDES stormwater authority`,
      description:
        "Construction that disturbs one acre or more, or is part of a larger common plan of development, needs coverage under the Construction General Permit (file a Notice of Intent) and a stormwater pollution prevention plan. Cities and counties may add their own grading or erosion-control permits.",
      frequency: "per_event",
      appliesWhen: { field: "disturbedAcres", op: ">=", value: 1 },
      exemptions: [
        "Sites that disturb under one acre and are not part of a larger common plan of development",
      ],
      formId: "Notice of Intent (NOI)",
      filingMethod: ["online"],
      reason: `Construction site disturbs ${p.disturbedAcres} acres (one acre or more triggers coverage)`,
      url: ["https://www.epa.gov/npdes/stormwater-discharges-construction-activities"],
    }),
  },
  {
    id: "industry.construction-building-permit",
    description: "Building permits for a construction project",
    inputs: ["industry", "projectValueUsd", "city", "county", "state"],
    when: (p) => p.industry === "construction" && (p.projectValueUsd ?? 0) > 0,
    items: (p) => ({
      title: "Obtain building permit(s) for the construction project",
      category: "permit",
      jurisdiction: "city",
      state: p.state,
      authority: `${p.city} building department (or ${countyLabel(p.county, p.state)} where unincorporated)`,
      description:
        "Most jurisdictions require a building permit, plan review and inspections before work starts; fees are usually based on project valuation, and separate trade permits (electrical, plumbing, mechanical) are common.",
      frequency: "per_event",
      url: statePermitLinks(p.state),
      appliesWhen: { field: "projectValueUsd", op: ">", value: 0 },
      reason: `Construction project valued at ${p.projectValueUsd} USD`,
    }),
  },
  {
    id: "industry.food-service-premises",
    description: "Food permits for businesses that serve food but are not restaurants",
    inputs: californiaFoodInputs,
    when: (p) =>
      p.foodService &&
      p.industry !== "restaurant" &&
      !californiaHomeFood(p) &&
      !californiaIndependentFoodOffice(p),
    items: (p) => ({
      title: "Obtain food establishment / health permit",
      category: "permit",
      jurisdiction: "county",
      state: p.state,
      authority: `${countyLabel(p.county, p.state)} health department (${stateName(p.state)})`,
      description:
        "Businesses that prepare or serve food (cafes inside retail, caterers, bars with food) generally need a health department permit and inspection, even when food is not their main activity.",
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      url: statePermitLinks(p.state),
      appliesWhen: { field: "foodService", op: "==", value: true },
      reason: "Business prepares or serves food",
    }),
  },
  {
    id: "industry.real-estate",
    description: "Real estate broker licensing",
    inputs: ["industry", "state"],
    when: (p) => p.industry === "real_estate",
    items: (p) => ({
      title: `Obtain real estate broker license (${stateName(p.state)})`,
      category: "license",
      jurisdiction: "state",
      state: p.state,
      authority: auth(p.state).realEstate,
      description: "Brokerage entities need a licensed designated broker and entity registration.",
      rrule: "FREQ=YEARLY;INTERVAL=2",
      anchor: "license_issued",
      url: statePermitLinks(p.state),
      reason: "Industry is real estate",
    }),
  },
  {
    id: "industry.healthcare",
    description: "Healthcare facility licensing, NPI and HIPAA",
    inputs: ["industry", "state"],
    when: (p) => p.industry === "healthcare",
    items: (p) => [
      {
        title: `Obtain professional / facility license (${stateName(p.state)})`,
        category: "license",
        jurisdiction: "state",
        state: p.state,
        authority: auth(p.state).health,
        description:
          "Practitioners and facilities are licensed by state boards; some states restrict entity forms.",
        rrule: "FREQ=YEARLY;INTERVAL=2",
        anchor: "license_issued",
        url: statePermitLinks(p.state),
        reason: "Industry is healthcare",
      },
      {
        title: "Obtain organizational NPI and comply with HIPAA",
        category: "registration",
        jurisdiction: "federal",
        authority: "CMS / HHS",
        description:
          "National Provider Identifier for billing and HIPAA privacy/security program for covered entities.",
        frequency: "once",
        reason: "Industry is healthcare",
        url: [
          "https://www.cms.gov/regulations-and-guidance/administrative-simplification/nationalprovidentstand",
        ],
        provenance: {
          confidence: "checked",
          checkedOn: "2026-10-19",
          sources: [
            "https://www.cms.gov/regulations-and-guidance/administrative-simplification/nationalprovidentstand",
          ],
        },
      },
    ],
  },
  {
    id: "industry.alcohol",
    description: "State alcohol licensing",
    inputs: ["industry", "alcoholActivity", "state"],
    when: (p) => p.industry === "alcohol" && p.state !== "CA",
    items: (p) => ({
      title: `Obtain state alcohol ${p.alcoholActivity} license (${stateName(p.state)})`,
      category: "license",
      jurisdiction: "state",
      state: p.state,
      authority: auth(p.state).alcohol,
      description:
        "License class depends on activity (on-premise, off-premise, manufacturing, distribution); local approval is often required too.",
      rrule: "FREQ=YEARLY",
      anchor: "license_issued",
      url: statePermitLinks(p.state),
      reason: `Alcohol activity is ${p.alcoholActivity}`,
    }),
  },
  {
    id: "industry.cannabis",
    description: "State cannabis licensing and federal tax/regulatory status",
    inputs: ["industry", "cannabisActivity", "state"],
    when: (p) => p.industry === "cannabis",
    items: (p) => {
      const c = stateInfo(p.state).cannabis;
      const name = stateName(p.state);
      const licensable = c.status === "adult_use" || c.status === "medical_only";
      const first = licensable
        ? {
            title: `Obtain state cannabis ${p.cannabisActivity} license (${name})`,
            category: "license" as const,
            jurisdiction: "state" as const,
            state: p.state,
            authority: c.regulator ?? `${name} cannabis regulator`,
            description:
              c.status === "adult_use"
                ? "Adult-use and medical cannabis businesses are licensed by the state regulator, usually with local approval and caps or social-equity rules."
                : `Only the state medical program is licensed; license categories are often capped and competitive. ${c.note ?? ""}`.trim(),
            rrule: "FREQ=YEARLY",
            anchor: "license_issued",
            reason: `Industry is cannabis (${p.cannabisActivity}); ${name} status is ${c.status.replace("_", " ")}`,
            url: stateInfo(p.state).local.url,
          }
        : {
            title: `No state licensing pathway for cannabis ${p.cannabisActivity} in ${name}`,
            category: "license" as const,
            jurisdiction: "state" as const,
            state: p.state,
            authority: `${name} attorney general / state law enforcement`,
            description: `${name} has no lawful licensed THC cannabis industry (at most limited CBD or low-THC access); commercial cannabis activity is unlawful under state law. Hemp-derived products are regulated separately by state agriculture and the FDA.`,
            frequency: "ongoing" as const,
            reason: `Industry is cannabis; ${name} status is ${c.status.replace("_", " ")}`,
            url: stateInfo(p.state).local.url,
          };
      return [
        first,
        {
          title: "Confirm federal controlled-substance status and tax treatment (IRC §280E)",
          category: "recordkeeping" as const,
          jurisdiction: "federal" as const,
          authority: "DEA / IRS",
          description:
            "Cannabis businesses remain subject to the federal Controlled Substances Act; while cannabis is a Schedule I or II substance, IRC §280E limits deductions for businesses trafficking in it. Banking and interstate commerce restrictions also apply.",
          frequency: "ongoing" as const,
          reason: "Industry is cannabis",
          url: ["https://www.irs.gov/newsroom/news-releases-for-june-2024"],
          provenance: {
            confidence: "checked",
            checkedOn: "2026-10-19",
            sources: ["https://www.irs.gov/newsroom/news-releases-for-june-2024"],
          },
        },
      ];
    },
  },
  {
    id: "industry.childcare",
    description: "Child care facility licensing",
    inputs: ["industry", "state", "homeBased", "activities"],
    when: (p) => p.industry === "childcare" || isCaliforniaFamilyChildCareHome(p),
    items: (p) =>
      p.state === "CA"
        ? californiaChildCareChecklist(p)
        : {
            title: `Obtain child care facility license (${stateName(p.state)})`,
            category: "license",
            jurisdiction: "state",
            state: p.state,
            authority: auth(p.state).childCare,
            description: "Facility licensing with background checks, staff ratios and inspections.",
            rrule: "FREQ=YEARLY",
            anchor: "license_issued",
            reason: "Industry is child care",
            url: stateInfo(p.state).local.url,
          },
  },
  {
    id: "industry.transportation",
    description: "USDOT registration for interstate commercial vehicles",
    inputs: ["industry", "commercialVehicles"],
    when: (p) => {
      const v = p.commercialVehicles;
      if (p.industry !== "transportation" || !v?.interstate) {
        return false;
      }
      return (
        (v.grossWeightLbs ?? 0) >= 10_001 ||
        (v.passengerCapacity ?? 0) >= 16 ||
        ((v.passengerCapacity ?? 0) >= 9 && !!v.forHire) ||
        !!v.carriesHazmat
      );
    },
    items: () => ({
      title: "Register with FMCSA for a USDOT number",
      category: "registration",
      jurisdiction: "federal",
      authority: "FMCSA",
      description:
        "Interstate operators of vehicles over 10,000 lbs, passenger vehicles over the capacity limits, or placardable hazmat carriers must register, file the MCS-150 biennial update, and carry required insurance.",
      rrule: "FREQ=YEARLY;INTERVAL=2",
      anchor: "assigned",
      reason: "Interstate commercial vehicle operations meet the USDOT registration thresholds",
      url: ["https://www.fmcsa.dot.gov/registration"],
      provenance: {
        confidence: "checked",
        checkedOn: "2026-10-19",
        sources: ["https://www.fmcsa.dot.gov/registration"],
      },
    }),
  },
];
