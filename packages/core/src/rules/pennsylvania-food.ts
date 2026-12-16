import { normalizeCity, normalizeCounty } from "../names";
import type { ResolvedProfile, Rule } from "../types";

const municipalFoodOffices: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  beaver: {
    ambridge: "Ambridge Borough",
    beaver: "Beaver Borough",
    conway: "Conway Borough",
    monaca: "Monaca Borough",
  },
  carbon: {
    bowmanstown: "Bowmanstown Borough",
    "jim thorpe": "Jim Thorpe Borough",
    lansford: "Lansford Borough",
    lehighton: "Lehighton Borough",
    palmerton: "Palmerton Borough",
    weatherly: "Weatherly Borough",
  },
};

const directory =
  "https://www.pa.gov/content/dam/copapwp-pagov/en/pda/documents/consumer_protection/foodsafety/retail-food/retail-food/documents/Local%20Health%20Departments.pdf";

export function pennsylvaniaMunicipalFoodOffice(p: ResolvedProfile): string | undefined {
  if (p.state !== "PA" || p.inUnincorporatedArea === true || !p.county || !p.city) {
    return undefined;
  }
  const county = normalizeCounty(p.county);
  const city = normalizeCity(p.city).replace(/ borough$/, "");
  const offices = Object.hasOwn(municipalFoodOffices, county) ? municipalFoodOffices[county] : undefined;
  return offices && Object.hasOwn(offices, city) ? offices[city] : undefined;
}

export const pennsylvaniaMunicipalFoodRule: Rule = {
  id: "industry.pa-municipal-food-license",
  description: "Retail food licensing authority in selected Pennsylvania municipalities",
  inputs: ["state", "county", "city", "inUnincorporatedArea", "industry", "activities", "homeBased"],
  when: (p) =>
    (p.industry === "restaurant" || p.activities?.includes("food-service") === true) &&
    pennsylvaniaMunicipalFoodOffice(p) !== undefined,
  items: (p) => {
    const authority = pennsylvaniaMunicipalFoodOffice(p);
    return authority
      ? [
          {
            title: "Obtain food service establishment / health permit",
            category: "permit",
            jurisdiction: "city",
            state: "PA",
            authority,
            description: "Plan review, inspection and operating permit for food service.",
            frequency: "ongoing",
            cost: { basis: "varies", currency: "USD" },
            url: [directory],
            reason: "Industry is restaurant / food service",
          },
        ]
      : [];
  },
};
