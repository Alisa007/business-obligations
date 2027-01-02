import { oregonBusinessRoutesRule } from "./oregon-business-routes";
import { oregonLaneRule } from "./oregon-lane";
import { countyLabel, placeFacts } from "../jurisdiction";
import { pennsylvaniaMunicipalFoodOffice } from "./pennsylvania-food";
import { satisfies, validateCondition } from "../applicability";
import { feeCost, penaltyOf } from "../fee";
import { draftSchedule } from "../rrule";
import type { ItemDraft, Rule } from "../types";
import {
  findCity,
  findCounty,
  normalizeCounty,
  normalizeCity,
  stateInfo,
  type CityLookup,
  type CountyLookup,
} from "../data";
import type { LocalItem } from "../data/types";
import type { ResolvedProfile } from "../types";
import { isBerkeleyCityFoodLocation } from "./california-permits";
import {
  fixedMichiganRestaurantOffice,
  isMichiganCountyFoodLicense,
  michiganFixedExpiry,
  michiganFixedRestaurantCost,
  michiganFixedRestaurantPenalty,
} from "./restaurant-permit-office";
import { matchesCaliforniaCountyServiceArea } from "./california-county-service-areas";
import { isIncorporatedAlamedaCity, stableWorksiteItemKey } from "./california-worksite";

const isEugeneCity = (p: ResolvedProfile) =>
  p.state === "OR" &&
  normalizeCounty(p.county) === "lane" &&
  normalizeCity(p.city) === "eugene" &&
  p.inUnincorporatedArea !== true;

/** The seed items that apply to this business: those whose `appliesWhen` the profile satisfies and whose `unless` it does not. */
export function applicable(items: LocalItem[], p: ResolvedProfile): LocalItem[] {
  return items.filter((it) => {
    for (const [name, condition] of [
      ["appliesWhen", it.appliesWhen],
      ["unless", it.unless],
    ] as const) {
      const issue = condition && validateCondition(condition);
      if (issue) {
        throw new Error(`Invalid ${name} on ${it.id}: ${issue}`);
      }
    }
    return satisfies(it.appliesWhen, p) && !(it.unless && satisfies(it.unless, p));
  });
}

/** Optional fields a seed item may carry beyond the common ones, copied onto the emitted item when present. */
export function extras(it: LocalItem, entryCheckedOn: string | undefined, profile?: ResolvedProfile) {
  const checkedOn = it.checkedOn ?? entryCheckedOn;
  const level = it.verificationLevel ?? "requirement";
  const confirmed = level === "requirement";
  const key = stableWorksiteItemKey(it.id);
  return {
    ...(key ? { key } : {}),
    ...(!confirmed || it.kind === "prompt" ? { kind: "prompt" as const, verificationLevel: level } : {}),
    ...(it.obligationType ? { obligationType: it.obligationType } : {}),
    ...(it.classification ? { classification: it.classification } : {}),
    ...(it.issuerLevel ? { issuerLevel: it.issuerLevel } : {}),
    ...(it.appliesWhen ? { appliesWhen: it.appliesWhen } : {}),
    ...(it.unless ? { unless: it.unless } : {}),
    ...(it.exemptions ? { exemptions: it.exemptions } : {}),
    ...(it.supersedes ? { supersedes: it.supersedes } : {}),
    ...(it.preemptedBy ? { preemptedBy: it.preemptedBy } : {}),
    ...(it.formId ? { formId: it.formId } : {}),
    ...(it.filingMethod ? { filingMethod: it.filingMethod } : {}),
    ...(it.processingTime ? { processingTime: it.processingTime } : {}),
    ...(it.processing && profile && satisfies(it.processing.appliesWhen, profile)
      ? { processingDays: it.processing.days }
      : {}),
    ...(it.renewal ? { renewal: it.renewal } : {}),
    ...feeCost(it),
    ...penaltyOf(it),
    // A seed entry carries the date it was checked against the official pages; the items inherit it.
    ...(checkedOn
      ? {
          provenance: {
            confidence: confirmed ? ("checked" as const) : ("unconfirmed" as const),
            checkedOn,
            sources: it.url ?? [],
          },
        }
      : {}),
  };
}

const INPUTS = [
  "industry",
  "naics",
  "state",
  "employeeCount",
  "sellsTaxableGoods",
  "entityType",
  "sCorpElection",
  "usesTradeName",
  "activities",
  "annualPayroll",
  "annualRevenue",
  "fiscalYearEndMonth",
  "businessPropertyValueUsd",
  "quarterlyPayrollUsd",
  "businessAgeYears",
  "hasAutomatedPayrollSystem",
  "hasQualifiedRetirementPlan",
  "foodService",
  "homeBased",
  "hasSignage",
  "projectTypes",
  "buildingYearBuilt",
  "buildingUse",
  "disturbsPaint",
  "city",
  "county",
] as const;

// An explicitly unincorporated parcel can still use one of these municipal mailing names.
const BERKELEY_FIXED_FOOD_PERMIT = "berkeley-ca.fixed-food-permit";

const LA_MUNICIPAL_MAILING_NAMES = new Set(["shreveport", "bossier city", "natchitoches", "houma"]);
const usesLaCitySeed = (p: ResolvedProfile): boolean =>
  p.state !== "LA" ||
  p.inUnincorporatedArea !== true ||
  !LA_MUNICIPAL_MAILING_NAMES.has(p.city.trim().toLowerCase());

/**
 * A rule that emits city-specific items from city seeds. The bundled rule uses the bundled seeds; pass your own
 * list (`seededCityRule(indexCities(seeds), "my.cities")`) to add cities without bundling them.
 */
export function seededCityRule(lookup: CityLookup, id = "local.seeded-city"): Rule {
  return {
    id,
    description: "City-specific licences and taxes for seeded cities (see data/cities/)",
    inputs: [...INPUTS, "inUnincorporatedArea", "zip"],
    when: (p) => usesLaCitySeed(p) && (lookup(p.state, p.city, p.county)?.items.length ?? 0) > 0,
    items: (p) => {
      const j = lookup(p.state, p.city, p.county)!;
      return (
        applicable(j.items, p)
          .filter((it) => it.id !== BERKELEY_FIXED_FOOD_PERMIT || isBerkeleyCityFoodLocation(p))
          // An address outside city limits must not inherit a business license or lodging-tax filing from its postal city.
          .filter(
            (it) =>
              !(
                p.state === "CA" &&
                p.inUnincorporatedArea === true &&
                (it.obligationType === "business_license" || it.obligationType === "lodging_tax")
              ),
          )
          .map((it) => ({
            title: it.title,
            category: it.category,
            jurisdiction: "city" as const,
            state: p.state,
            authority: it.authority,
            description: it.description,
            // A permanent health permit remains in force independently of one-off special-event permits.
            ...(it.id === BERKELEY_FIXED_FOOD_PERMIT ? { frequency: "ongoing" as const } : draftSchedule(it)),
            url: it.url ? [...it.url] : undefined,
            ...extras(it, j.checkedOn, p),
            ...(p.state === "OR" && it.id === "springfield-or.local-licenses"
              ? { kind: "prompt" as const, verificationLevel: "page_only" as const }
              : {}),
            // Nevada postal city names alone do not prove a parcel lies inside municipal limits.
            ...(p.state === "NV" &&
            p.zip &&
            p.inUnincorporatedArea === undefined &&
            it.obligationType === "business_license" &&
            it.supersedes?.includes("local.business-license")
              ? { kind: "prompt" as const, verificationLevel: "page_only" as const }
              : {}),
            reason: `Business is located in ${j.city}, ${j.state}`,
          }))
      );
    },
  };
}

const INCORPORATED_JEFFERSON = new Set([
  "grand isle",
  "gretna",
  "harahan",
  "kenner",
  "jean lafitte",
  "westwego",
]);

// These county programs do not apply inside an incorporated municipality.
const INCORPORATED_SANTA_BARBARA = new Set([
  "buellton",
  "carpinteria",
  "goleta",
  "guadalupe",
  "lompoc",
  "santa barbara",
  "santa maria",
  "solvang",
]);
const INCORPORATED_SAN_LUIS_OBISPO = new Set([
  "arroyo grande",
  "atascadero",
  "grover beach",
  "morro bay",
  "paso robles",
  "el paso de robles",
  "pismo beach",
  "san luis obispo",
]);

function countyItemAtPlace(it: LocalItem, p: ResolvedProfile): boolean {
  if (p.state === "CA" && p.inUnincorporatedArea !== true) {
    const city = p.city.trim().toLowerCase();
    if (
      (it.id === "santa-barbara-ca.county-tot-report" && INCORPORATED_SANTA_BARBARA.has(city)) ||
      (it.id === "san-luis-obispo-ca.county-business-license" && INCORPORATED_SAN_LUIS_OBISPO.has(city))
    ) {
      return false;
    }
  }

  if (it.id === "duson-acadia-la.hotel-occupancy-report") {
    return p.inUnincorporatedArea !== true && p.city.trim().toLowerCase() === "duson";
  }

  if (p.state === "LA" && p.inUnincorporatedArea !== true) {
    const city = p.city.trim().toLowerCase();
    if (
      (it.id === "caddo-la.parish-alcohol" && city === "shreveport") ||
      ((it.id === "bossier-la.parish-alcohol" || it.id === "bossier-la.parish-building-permit") &&
        city === "bossier city") ||
      (it.id === "natchitoches-la.parish-commercial-zoning" && city === "natchitoches")
    ) {
      return false;
    }
  }

  if (
    (it.id === "caddo-la.unincorporated-occupational-license" || it.id === "caddo-la.mpc-occupancy") &&
    p.city.trim().toLowerCase() === "shreveport"
  ) {
    // A Shreveport profile already receives the city pathway. Where the address
    // is outside city limits, the local plan needs the actual parish location.
    return false;
  }

  // Recognized municipalities have their own occupational and lodging permits. Other addresses
  // get a boundary check, not a definitive unincorporated-area requirement.
  return !(
    (it.id === "jefferson-parish-la.occupational-license" ||
      it.id === "jefferson-parish-la.lodging-license") &&
    INCORPORATED_JEFFERSON.has(p.city.trim().toLowerCase())
  );
}

/** A postal alias or ZIP is not evidence that an address is outside municipal limits. */
const unincorporatedLocation = (p: ResolvedProfile): boolean | undefined => {
  if (p.inUnincorporatedArea !== undefined) {
    return p.inUnincorporatedArea;
  }
  const place = { ...p, city: findCity(p.state, p.city, p.county)?.city ?? p.city };
  return placeFacts({ jurisdiction: "city", state: p.state }, place)?.incorporated === true
    ? false
    : undefined;
};

function ohioFoodOperation(it: LocalItem, p: ResolvedProfile) {
  if (p.state !== "OH" || !it.id.endsWith(".food-license")) {
    return undefined;
  }
  if (p.activities?.some((a) => a === "temporary-food-facility" || a === "temporary-food-vendor")) {
    return "temporary";
  }
  if (
    p.naics?.startsWith("72233") ||
    p.activities?.some(
      (a) =>
        a === "food-truck" ||
        a === "mobile-food" ||
        a === "mobile-food-facility" ||
        a === "mobile-food-vending" ||
        a === "compact-mobile-food",
    )
  ) {
    return "mobile";
  }
  return undefined;
}

function countyItemSchedule(it: LocalItem, p: ResolvedProfile) {
  if (
    it.id === "essex-ny.occupancy-tax-return" &&
    p.activities?.some(
      (a) => a === "short-term-rental" || a === "short-term-vacation-rental" || a === "vacation-rental",
    )
  ) {
    return draftSchedule({ rrule: "FREQ=YEARLY;BYMONTH=1,2,3,4,5,6,7,8,9,10,11,12;BYMONTHDAY=20" });
  }
  const foodOperation = ohioFoodOperation(it, p);
  if (foodOperation === "mobile") {
    return { frequency: "ongoing" as const, deadline: "Renew before operating in the new licensing period" };
  }
  if (foodOperation === "temporary") {
    return { frequency: "per_event" as const, deadline: "Obtain a temporary license before the event" };
  }
  if (it.id !== "placer-ca.transient-occupancy-tax-return") {
    return draftSchedule(it);
  }
  const amount = p.placerTotCollectedPriorFiscalYearUsd;
  if (amount === undefined) {
    return {
      frequency: "ongoing" as const,
      deadline: "Normally quarterly; monthly if prior fiscal-year occupancy tax collected exceeded $400,000",
    };
  }
  const byMonth = amount > 400_000 ? "1,2,3,4,5,6,7,8,9,10,11,12" : "1,4,7,10";
  return draftSchedule({
    rrule: `FREQ=YEARLY;BYMONTH=${byMonth};BYMONTHDAY=-1`,
    deadlineNote: "confirm the county date if the post office is closed",
  });
}

/**
 * A rule that emits county-level items from county seeds (for example business personal property returns filed
 * with the county assessor). Pass your own list with `seededCountyRule(indexCounties(seeds), "my.counties")`.
 */
export function seededCountyRule(lookup: CountyLookup, id = "local.seeded-county"): Rule {
  return {
    id,
    description: "County-level filings and licences for seeded counties (see data/counties/)",
    inputs: [...INPUTS, "inUnincorporatedArea", "placerTotCollectedPriorFiscalYearUsd"],
    when: (p) => (lookup(p.state, p.county)?.items.length ?? 0) > 0,
    items: (p) => {
      const j = lookup(p.state, p.county)!;
      const fixedMichiganOffice = lookup === findCounty ? fixedMichiganRestaurantOffice(p) : undefined;
      return applicable(j.items, p)
        .filter((it) => countyItemAtPlace(it, p))
        .filter(
          (it) =>
            !(
              (it.id.endsWith(".food-license") ||
                (it.id.endsWith(".retail-food-license") &&
                  it.authority === "Pennsylvania Department of Agriculture")) &&
              pennsylvaniaMunicipalFoodOffice(p)
            ),
        )
        .filter((it) => matchesCaliforniaCountyServiceArea(it.id, p))
        .flatMap((it): ItemDraft[] => {
          const alamedaLicense = p.state === "CA" && it.id === "alameda-ca.business-license";
          const alamedaWorksite = alamedaLicense && p.activities?.includes("unincorporated-alameda-site");
          let unincorporated =
            alamedaWorksite || !it.requiresUnincorporatedLocation ? true : unincorporatedLocation(p);
          if (unincorporated === undefined && alamedaLicense && isIncorporatedAlamedaCity(p)) {
            unincorporated = false;
          }
          if (unincorporated === false) {
            return [];
          }
          const miFood =
            fixedMichiganOffice?.jurisdiction === "county" && isMichiganCountyFoodLicense(it.id, p.county);
          const wrongStateFee =
            miFood && ["eaton-mi.food-license", "isabella-mi.food-license"].includes(it.id);
          const reviewedRenewal = miFood ? fixedMichiganOffice.renewalRrule : undefined;
          const reviewedCost = michiganFixedRestaurantCost(miFood ? fixedMichiganOffice : undefined, p);
          const foodOperation = ohioFoodOperation(it, p);
          const original = extras(it, j.checkedOn, p);
          const sources = miFood
            ? [
                ...fixedMichiganOffice.url,
                ...(wrongStateFee || reviewedRenewal || reviewedCost
                  ? []
                  : (it.url ?? []).filter((url) => !fixedMichiganOffice.url.includes(url))),
              ]
            : it.url
              ? [...it.url]
              : undefined;
          const detail = miFood
            ? {
                ...original,
                ...(wrongStateFee || reviewedRenewal
                  ? { cost: { basis: "varies" as const, currency: "USD" as const } }
                  : {}),
                ...(reviewedRenewal ? { penalty: undefined } : {}),
                ...(reviewedCost
                  ? { cost: reviewedCost, penalty: michiganFixedRestaurantPenalty(fixedMichiganOffice, p) }
                  : {}),
                provenance: {
                  confidence: "checked" as const,
                  checkedOn:
                    (wrongStateFee || reviewedRenewal || reviewedCost
                      ? undefined
                      : original.provenance?.checkedOn) ?? "2026-12-16",
                  sources: sources ?? [],
                },
              }
            : original;
          return [
            {
              title:
                unincorporated === undefined && it.obligationType === "lodging_tax"
                  ? "Check whether county lodging tax applies to your address"
                  : unincorporated === undefined && it.supersedes?.includes("local.home-occupation")
                    ? "Check whether county home occupation rules apply to your address"
                    : foodOperation === "temporary"
                      ? "Obtain an Ohio temporary food license"
                      : it.title,
              category: it.category,
              jurisdiction: "county",
              state: p.state,
              authority: miFood ? fixedMichiganOffice.authority : it.authority,
              description:
                foodOperation === "temporary"
                  ? "Temporary Ohio food licenses expire after the licensed period and cannot be renewed."
                  : foodOperation === "mobile"
                    ? "Renew before operating in the new licensing period. For a mobile license, apply in your Ohio headquarters district or, if based out of state, where you first operate in Ohio."
                    : reviewedRenewal
                      ? "Apply to Jackson County for plan review and a food service license before opening. Annual licenses expire April 30. Use the county’s current renewal and fee information."
                      : wrongStateFee
                        ? "Apply to the local health district for plan review and a food service license before opening. Use the district’s renewal instructions and fee schedule for your facility."
                        : it.description,
              url: sources,
              reason: alamedaWorksite
                ? "Business conducts work at an unincorporated site in Alameda County, CA"
                : `Business is located in ${countyLabel(j.county, j.state)}, ${j.state}`,
              ...detail,
              ...(foodOperation === "temporary" ? { penalty: undefined } : {}),
              ...(unincorporated === undefined
                ? {
                    kind: "prompt" as const,
                    verificationLevel: "page_only" as const,
                    frequency: "ongoing" as const,
                    penalty: undefined,
                    provenance: detail.provenance
                      ? { ...detail.provenance, confidence: "unconfirmed" as const }
                      : undefined,
                  }
                : reviewedRenewal
                  ? draftSchedule({ rrule: reviewedRenewal })
                  : miFood && it.anchor === "license_issued"
                    ? michiganFixedExpiry
                    : countyItemSchedule(it, p)),
            },
          ];
        });
    },
  };
}

export const localRules: Rule[] = [
  {
    id: "local.business-license",
    description: "General local business license for the state's licensing regime",
    inputs: ["state", "city", "county", "zip", "homeBased", "inUnincorporatedArea", "activities"],
    when: (p) => {
      if (p.state === "NV") {
        const city = findCity(p.state, p.city, p.county);
        // These separately verified pathways replace the generic card at the actual local base.
        if (
          city &&
          (city.city === "Carson" || (city.city === "Sparks" && p.inUnincorporatedArea !== true)) &&
          applicable(city.items, p).some((it) =>
            ["sparks.local-licenses", "carson-nv.local-licenses"].includes(it.id),
          )
        ) {
          return false;
        }
        if (
          normalizeCounty(p.county) === "washoe" &&
          p.inUnincorporatedArea === true &&
          applicable(findCounty(p.state, p.county)?.items ?? [], p).some(
            (it) => it.id === "washoe-nv.washoe-unincorporated-license",
          )
        ) {
          return false;
        }
      }
      if (p.state === "CA") {
        const city = findCity(p.state, p.city, p.county);
        const matchingCounty = city?.counties.some(
          (county) => normalizeCounty(county) === normalizeCounty(p.county),
        );
        const outsideCity = unincorporatedLocation(p);
        // Only an authoritative finding in the actual jurisdiction can remove the generic card.
        if (outsideCity === true) {
          const county = findCounty(p.state, p.county);
          if (
            county?.notRequired?.includes("business_license") ||
            applicable(county?.items ?? [], p).some(
              (it) =>
                it.obligationType === "business_license" &&
                it.requiresUnincorporatedLocation === true &&
                it.kind !== "prompt" &&
                (it.verificationLevel ?? "requirement") === "requirement" &&
                matchesCaliforniaCountyServiceArea(it.id, p),
            )
          ) {
            return false;
          }
        } else if (matchingCounty && city?.notRequired?.includes("business_license")) {
          return false;
        }
      }
      if (p.state === "FL" && findCounty(p.state, p.county)?.notRequired?.includes("business_license")) {
        const city = findCity(p.state, p.city, p.county);
        if (
          p.inUnincorporatedArea === true ||
          (city?.counties.some((county) => normalizeCounty(county) === normalizeCounty(p.county)) &&
            city.notRequired?.includes("business_license"))
        ) {
          return false;
        }
      }
      return (
        !["MT", "LA", "CA", "WA", "NV"].includes(p.state) ||
        ![
          ...(usesLaCitySeed(p) ? (findCity(p.state, p.city, p.county)?.items ?? []) : []),
          ...(p.state === "LA"
            ? (findCounty(p.state, p.county)?.items ?? []).filter((it) => countyItemAtPlace(it, p))
            : []),
        ].some(
          (it) =>
            it.supersedes?.includes("local.business-license") &&
            applicable([it], p).length > 0 &&
            (p.state !== "CA" ||
              (it.kind !== "prompt" && (it.verificationLevel ?? "requirement") === "requirement")),
        )
      );
    },
    items: (p) => {
      const s = stateInfo(p.state);
      const county = p.state === "FL" ? findCounty(p.state, p.county) : undefined;
      if (county?.notRequired?.includes("business_license")) {
        return {
          title: "Check whether a city business tax receipt is required",
          category: "license",
          jurisdiction: "city",
          state: p.state,
          authority: "City licensing office",
          description:
            "The county does not require a general business tax receipt. Check city requirements separately.",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          reason: `Business is located in ${p.city}, ${p.state}`,
          url: county.sourceUrl,
        };
      }
      if (p.state === "CA") {
        const outsideCity = unincorporatedLocation(p);
        const businessCity = normalizeCity(p.city);
        const countyLicenseCities = ["malibu", "santa clarita", "westlake village"];
        if (
          normalizeCounty(p.county) === "los angeles" &&
          (outsideCity === true || countyLicenseCities.includes(businessCity))
        ) {
          const sources = [
            "https://ttc.lacounty.gov/business-license-requirements-2/",
            "https://ttc.lacounty.gov/business-license-general-information/",
          ];
          return {
            title: "Check Los Angeles County’s list of licensed business activities",
            description:
              "Los Angeles County licenses listed activities, not every business, at addresses in unincorporated Los Angeles County and in Malibu, Santa Clarita and Westlake Village. Use the County’s address and activity checks before applying. A county health permit, city zoning approval or another activity-specific permit is separate.",
            category: "license",
            jurisdiction: "county",
            authority: "Los Angeles County Treasurer and Tax Collector",
            state: p.state,
            frequency: "once",
            kind: "prompt",
            verificationLevel: "page_only",
            reason: "Check the business address and activity with Los Angeles County",
            url: sources,
            provenance: { confidence: "checked", checkedOn: "2026-12-14", sources },
          };
        }
        const hasCityRequirement =
          outsideCity !== true &&
          applicable(findCity(p.state, p.city, p.county)?.items ?? [], p).some(
            (it) =>
              it.obligationType === "business_license" &&
              (it.verificationLevel ?? "requirement") === "requirement",
          );
        if (hasCityRequirement) {
          return [];
        }
        return {
          title: "Check whether a local business license is required",
          category: "license",
          jurisdiction: outsideCity === true ? "county" : "city",
          state: p.state,
          authority: "Local city or county licensing office",
          description: s.local.description,
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          reason: `Business is located in ${p.city}, ${p.state}`,
          url: s.local.url,
        };
      }
      return {
        title: `${s.local.title} — ${p.city}, ${countyLabel(p.county, p.state)}, ${s.name}`,
        category: "license",
        jurisdiction: p.state === "NV" && p.inUnincorporatedArea === true ? "county" : "city",
        state: p.state,
        authority: `${s.local.authority}: ${p.city} / ${countyLabel(p.county, p.state)}${p.zip ? ` (ZIP ${p.zip})` : ""}`,
        description: s.local.description,
        ...(p.state === "NV"
          ? { frequency: "ongoing" as const }
          : { rrule: "FREQ=YEARLY", anchor: "license_issued" }),
        cost: {
          basis: "varies",
          currency: "USD",
          note: "The fee depends on the type of business and is set by the city or county.",
        },
        url: s.local.url,
        provenance: {
          confidence: "checked" as const,
          checkedOn: "2026-10-19",
          sources: s.local.url,
        },
        reason: `Business is located in ${p.city}, ${p.state}`,
      };
    },
  },
  {
    id: "local.home-occupation",
    description: "Home occupation permit",
    inputs: ["homeBased", "city", "county", "state", "inUnincorporatedArea"],
    when: (p) =>
      p.homeBased &&
      !(
        p.state === "CA" &&
        unincorporatedLocation(p) === true &&
        applicable(findCounty(p.state, p.county)?.items ?? [], p).some(
          (it) =>
            it.requiresUnincorporatedLocation &&
            it.supersedes?.includes("local.home-occupation") &&
            matchesCaliforniaCountyServiceArea(it.id, p),
        )
      ) &&
      ((p.state !== "MT" && p.state !== "LA") ||
        !usesLaCitySeed(p) ||
        !applicable(findCity(p.state, p.city, p.county)?.items ?? [], p).some((it) =>
          it.supersedes?.includes("local.home-occupation"),
        )),
    items: (p) => {
      if (
        p.state === "OR" &&
        normalizeCity(p.city) === "salem" &&
        ["marion", "polk"].includes(normalizeCounty(p.county)) &&
        p.inUnincorporatedArea !== true
      ) {
        return {
          title: "Check Salem’s home occupation standards",
          description:
            "A home occupation that meets Salem’s standards does not need special approval or a city business license. Check eligibility and limits under SRC Chapter 700. A Live Work use follows a different path; alterations and separately regulated activities may need other approvals.",
          category: "permit",
          jurisdiction: "city",
          state: p.state,
          authority: "Salem Planning Division",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          url: ["https://www.cityofsalem.net/business/business-resources/licenses/start-a-home-business"],
          reason: "Business is home-based",
        };
      }
      if (isEugeneCity(p)) {
        return {
          title: "Check zoning for your Eugene home business",
          description:
            "Eugene does not require a permit for a qualifying home business use under EC 9.5350. Check the zoning standards for residents, employees, deliveries and outdoor activity. Alterations and regulated activities may still require separate approvals.",
          category: "permit",
          jurisdiction: "city",
          state: p.state,
          authority: "Eugene Building and Permit Services",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          url: ["https://www.eugene-or.gov/DocumentCenter/View/4520/Home-Occupation-Standards"],
          reason: "Business is home-based",
        };
      }
      const oregonHomeCity =
        p.state === "OR" && unincorporatedLocation(p) !== true
          ? findCity(p.state, p.city, p.county)
          : undefined;
      if (oregonHomeCity?.counties.some((county) => normalizeCounty(county) === normalizeCounty(p.county))) {
        if (oregonHomeCity.city === "Bend" || oregonHomeCity.city === "Beaverton") {
          const bend = oregonHomeCity.city === "Bend";
          return {
            title: bend ? "Check Bend home business zoning" : "Check Beaverton home business zoning",
            category: "permit",
            jurisdiction: "city",
            state: p.state,
            authority: "Local planning and zoning department",
            description: bend
              ? "Class A home businesses with no on-site staff from outside the home and no customer visits do not need land use approval if they meet the city standards. Class B and C businesses need Type I and II approval, respectively. Those two classes cannot share a site with a Type II short-term rental."
              : "Check residential zoning and whether you need a home occupation permit. The answer depends on the type of business and activity at the home. This review is separate from the city business license.",
            frequency: "once",
            kind: "prompt",
            verificationLevel: "page_only",
            url: bend
              ? ["https://bend.municipal.codes/BDC/3.6.200#N"]
              : ["https://beavertonoregon.gov/business-licenses"],
            reason: "Business is home-based",
          };
        }
      }
      const url = stateInfo(p.state).local.url;
      if (p.state === "CA") {
        const city = findCity(p.state, p.city, p.county)?.city;
        return {
          title: "Check zoning rules for your California home business",
          category: "permit",
          jurisdiction: "city",
          state: p.state,
          authority: "Local planning and zoning department",
          description:
            city === "Palo Alto"
              ? "Palo Alto allows qualifying home occupations without a separate home occupation permit, but limits on-site employees, floor area, deliveries and signage. Check the city's zoning limits; the annual business registry exemption filing is separate."
              : city === "San Diego"
                ? "San Diego allows qualifying home occupations as a limited use in designated zones. Check the limits in Municipal Code section 141.0308; a Neighborhood Use Permit can authorize certain deviations. The Business Tax Certificate and activity-specific permits are separate."
                : "Confirm that your address and activity meet local home occupation zoning rules. Some jurisdictions require a permit or clearance; others allow qualifying home occupations without a separate permit. A business registration or an activity-specific approval is separate.",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          url:
            city === "Palo Alto"
              ? [
                  "https://www.cityofpaloalto.org/files/assets/public/planning-amp-development-services/file-migration/current-planning/forms-and-guidelines/home-business-limitations.pdf",
                ]
              : city === "San Diego"
                ? ["https://docs.sandiego.gov/municode/municodechapter14/ch14art01division03.pdf#page=26"]
                : url,
          reason: "Business is home-based",
        };
      }
      return {
        title: `Obtain home occupation permit from ${p.city} planning/zoning`,
        category: "permit",
        jurisdiction: "city",
        state: p.state,
        authority: `${p.city} (${countyLabel(p.county, p.state)}) planning/zoning department`,
        description:
          "Home-based businesses need a home occupation permit and must comply with zoning limits (signage, customers, employees).",
        frequency: "once",
        cost: { basis: "varies", currency: "USD", note: "The permit fee is set in the city's fee schedule." },
        url,
        provenance: {
          confidence: "checked" as const,
          checkedOn: "2026-10-19",
          sources: url,
        },
        reason: "Business is home-based",
      };
    },
  },
  {
    id: "local.certificate-of-occupancy",
    description: "Certificate of occupancy for commercial premises",
    inputs: ["homeBased", "industry", "city", "county", "state", "floorAreaSqFt", "inUnincorporatedArea"],
    when: (p) =>
      !p.homeBased &&
      p.industry !== "transportation" &&
      ((p.state !== "MT" && p.state !== "LA") ||
        !usesLaCitySeed(p) ||
        !applicable(findCity(p.state, p.city, p.county)?.items ?? [], p).some((it) =>
          it.supersedes?.includes("local.certificate-of-occupancy"),
        )),
    items: (p) => {
      if (isEugeneCity(p)) {
        return {
          title: "Check approved use and occupancy for your Eugene premises",
          description:
            "Before leasing or opening, check the legally established occupancy and allowed zoning use with Eugene Building and Permit Services. Construction, tenant improvements or changes in use or occupancy may require permits. Do not assume every new tenant needs a new certificate.",
          category: "permit",
          jurisdiction: "city",
          state: p.state,
          authority: "Eugene Building and Permit Services",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          url: ["https://www.eugene-or.gov/1159/Locating-Your-Business"],
          reason: "Business operates from commercial premises",
        };
      }
      const irving =
        p.state === "TX" && !p.inUnincorporatedArea && findCity("TX", p.city, p.county)?.city === "Irving";
      const greenBay =
        p.state === "WI" && !p.inUnincorporatedArea && findCity("WI", p.city, p.county)?.city === "Green Bay";
      const url = irving
        ? ["https://irvingtx.gov/Online-Permit-Instructions"]
        : greenBay
          ? ["https://www.greenbaywi.gov/315/Permitting-Process"]
          : stateInfo(p.state).local.url;
      if (p.state === "CA") {
        const city = findCity(p.state, p.city, p.county);
        if (
          city?.items.some(
            (it) => it.obligationType === "certificate_of_occupancy" && applicable([it], p).length > 0,
          )
        ) {
          return [];
        }
        const sandiego = city?.city === "San Diego";
        return {
          title: "Check whether your premises need a new certificate of occupancy",
          authority: "Local building department",
          description: sandiego
            ? "San Diego issues new certificates for projects such as new nonresidential buildings and changes in occupancy classification. It does not issue a new certificate solely for a change of tenant or owner, or remodeling that leaves occupancy and occupant load unchanged. Ask for the existing certificate when appropriate."
            : "Confirm that the premises are already approved for your intended use. A new certificate may be required for new construction or a change in use or occupancy classification; a new tenant alone does not necessarily need a new certificate.",
          category: "permit",
          state: p.state,
          jurisdiction: "city",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          url: sandiego
            ? ["https://www.sandiego.gov/development-services/forms-publications/information-bulletin/585"]
            : url,
          reason: "Business operates from commercial premises",
        };
      }
      return {
        title: `Obtain certificate of occupancy for premises in ${p.city}`,
        category: "permit",
        jurisdiction: "city",
        state: p.state,
        authority: `${p.city} (${countyLabel(p.county, p.state)}) building department`,
        description: irving
          ? "Get approval before occupying leased commercial space. Use Irving’s permit portal for the certificate of occupancy."
          : "The commercial space must be approved for its intended use before operating.",
        frequency: "once",
        cost: {
          basis: "varies",
          currency: "USD",
          note: "The fee is set in the city's fee schedule and depends on the space and its use.",
        },
        url,
        provenance: {
          confidence: "checked" as const,
          checkedOn: irving || greenBay ? "2026-12-17" : "2026-10-19",
          sources: url,
        },
        appliesWhen: { field: "homeBased", op: "==", value: false },
        exemptions: [
          "Home-based businesses, which are usually covered by home-occupation rules instead",
          "Transportation businesses without a fixed premises",
        ],
        reason: p.floorAreaSqFt
          ? `Business operates from ${p.floorAreaSqFt} sq ft of commercial premises`
          : "Business operates from commercial premises",
      };
    },
  },
  oregonBusinessRoutesRule,
  oregonLaneRule,
  /* @__PURE__ */ seededCityRule(findCity),
  /* @__PURE__ */ seededCountyRule(findCounty),
];

/** City permits triggered by premises facts rather than by seeded city data. */
export const premisesRules: Rule[] = [
  {
    id: "local.sign-permit",
    description: "Sign permit for exterior signage",
    inputs: ["hasSignage", "city", "county", "state"],
    when: (p) => p.hasSignage === true,
    items: (p) => {
      const url = stateInfo(p.state).local.url;
      if (p.state === "CA") {
        const city = findCity(p.state, p.city, p.county);
        if (city?.items.some((it) => it.obligationType === "sign_permit" && applicable([it], p).length > 0)) {
          return [];
        }
        return {
          title: "Check whether exterior signage needs a permit",
          authority: "Local planning or building department",
          description:
            "Check local sign rules before installation or alteration. Permit requirements depend on the sign type, size, lighting and location; some signs or changes are exempt. Zoning and design standards may still apply.",
          category: "permit",
          state: p.state,
          jurisdiction: "city",
          frequency: "once",
          kind: "prompt",
          verificationLevel: "page_only",
          url,
          reason: "Business displays exterior signage",
        };
      }
      return {
        title: "Obtain a sign permit before installing exterior signage",
        category: "permit",
        jurisdiction: "city",
        state: p.state,
        authority: `${p.city} planning or building department`,
        description:
          "Most cities require a permit for permanent exterior signs and regulate size, illumination and placement; landlords and zoning overlays may add rules.",
        frequency: "once",
        url,
        provenance: {
          confidence: "checked" as const,
          checkedOn: "2026-10-19",
          sources: url,
        },
        appliesWhen: { field: "hasSignage", op: "==", value: true },
        reason: "Business displays exterior signage",
      };
    },
  },
];
