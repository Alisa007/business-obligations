import { normalizeCity, normalizeCounty } from "../names";
import type { ResolvedProfile, Rule } from "../types";

const municipalFoodOffices: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  beaver: {
    ambridge: "Ambridge Borough",
    beaver: "Beaver Borough",
    conway: "Conway Borough",
    monaca: "Monaca Borough",
  },
  berks: { reading: "Reading City" },
  butler: { butler: "Butler City" },
  carbon: {
    bowmanstown: "Bowmanstown Borough",
    "jim thorpe": "Jim Thorpe Borough",
    lansford: "Lansford Borough",
    lehighton: "Lehighton Borough",
    palmerton: "Palmerton Borough",
    weatherly: "Weatherly Borough",
  },
  centre: { "state college": "State College Borough" },
  crawford: { titusville: "Titusville City" },
  cumberland: {
    "camp hill": "Camp Hill Borough",
    "east pennsboro": "East Pennsboro Township",
  },
  dauphin: {
    harrisburg: "Harrisburg City",
    hummelstown: "Hummelstown Borough",
    lykens: "Lykens Borough",
    paxtang: "Paxtang Borough",
    susquehanna: "Susquehanna Township",
  },
  elk: { johnsonburg: "Johnsonburg Borough", ridgway: "Ridgway Borough" },
  fayette: { ohiopyle: "Ohiopyle Borough", uniontown: "Uniontown City" },
  jefferson: {
    brockway: "Brockway Borough",
    brookville: "Brookville Borough",
    snyder: "Snyder Township",
  },
  lackawanna: {
    dunmore: "Dunmore Borough",
    moosic: "Moosic Borough",
    scranton: "Scranton City",
    vandling: "Vandling Borough",
  },
  lancaster: { columbia: "Columbia Borough", lancaster: "Lancaster City" },
  lawrence: { "new castle": "New Castle City" },
  lebanon: {
    cornwall: "Cornwall Borough",
    lebanon: "Lebanon City",
    "west lebanon": "West Lebanon Township",
  },
  lehigh: {
    allentown: "Allentown City",
    bethlehem: "Bethlehem City",
    catasauqua: "Catasauqua Borough",
    coopersburg: "Coopersburg Borough",
    coplay: "Coplay Borough",
    emmaus: "Emmaus Borough",
    "fountain hill": "Fountain Hill Borough",
    slatington: "Slatington Borough",
  },
  luzerne: {
    dupont: "Dupont Borough",
    "forty ft": "Forty Fort Borough",
    hanover: "Hanover Township",
    larksville: "Larksville Borough",
    nanticoke: "Nanticoke City",
    plymouth: "Plymouth Borough",
    "sugar notch": "Sugar Notch Borough",
    "wilkes-barre": "Wilkes-Barre City",
  },
  lycoming: { williamsport: "Williamsport City" },
  mckean: { bradford: "Bradford City", kane: "Kane Borough" },
  mercer: {
    farrell: "Farrell City",
    hermitage: "Hermitage City",
    sharon: "Sharon City",
    sharpsville: "Sharpsville Borough",
  },
  monroe: {
    "east stroudsburg": "East Stroudsburg Borough",
    stroudsburg: "Stroudsburg Borough",
  },
  montour: { danville: "Danville Borough" },
  northampton: {
    bath: "Bath Borough",
    bethlehem: "Bethlehem City",
    easton: "Easton City",
    "north catasauqua": "North Catasauqua Borough",
    northampton: "Northampton Borough",
    "west easton": "West Easton Borough",
  },
  northumberland: {
    northumberland: "Northumberland Borough",
    shamokin: "Shamokin City",
    sunbury: "Sunbury City",
  },
  schuylkill: {
    coaldale: "Coaldale Borough",
    frackville: "Frackville Borough",
    "mahanoy city": "Mahanoy City Borough",
    minersville: "Minersville Borough",
    pottsville: "Pottsville City",
    "schuylkill haven": "Schuylkill Haven Borough",
    shenandoah: "Shenandoah Borough",
    tamaqua: "Tamaqua Borough",
    tremont: "Tremont Borough",
  },
  venango: { franklin: "Franklin City" },
  warren: { warren: "Warren City" },
  washington: { monongahela: "Monongahela City" },
  westmoreland: {
    arnold: "Arnold City",
    greensburg: "Greensburg City",
    "lower burrell": "Lower Burrell City",
    monessen: "Monessen City",
    "new alexandria": "New Alexandria Borough",
    "new kensington": "New Kensington City",
    "west leechburg": "West Leechburg Borough",
  },
};

const municipalFoodSources: Readonly<Record<string, string>> = {
  "Bethlehem City": "https://www.bethlehem-pa.gov/online-services/forms-and-permits/",
  "Easton City": "https://www.easton-pa.com/193/Health-Department",
  "State College Borough": "https://www.statecollegepa.us/food-tattoo-and-massage-establishment-licenses",
  "Scranton City": "https://scrantonpa.gov/code/",
  "Wilkes-Barre City": "https://www.wilkes-barre.city/238/Health-Department",
};

const directory =
  "https://www.pa.gov/content/dam/copapwp-pagov/en/pda/documents/consumer_protection/foodsafety/retail-food/retail-food/documents/Local%20Health%20Departments.pdf";

export function pennsylvaniaMunicipalFoodOffice(p: ResolvedProfile): string | undefined {
  if (p.state !== "PA" || p.inUnincorporatedArea === true || !p.county || !p.city) {
    return undefined;
  }
  const county = normalizeCounty(p.county);
  const normalizedCity = normalizeCity(p.city);
  const city =
    county === "luzerne" ? normalizedCity.replace(/^wilkes barre(?= |$)/, "wilkes-barre") : normalizedCity;
  const offices = Object.hasOwn(municipalFoodOffices, county) ? municipalFoodOffices[county] : undefined;
  if (!offices) {
    return undefined;
  }
  const name = Object.hasOwn(offices, city) ? city : city.replace(/ (?:boro|borough|city|township|twp)$/, "");
  const office = Object.hasOwn(offices, name) ? offices[name] : undefined;
  return office &&
    (city === name ||
      city.replace(/ twp$/, " township").replace(/ boro$/, " borough") === normalizeCity(office))
    ? office
    : undefined;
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
    const direct = authority ? municipalFoodSources[authority] : undefined;
    return authority
      ? [
          {
            title: "Obtain food service establishment / health permit",
            category: "permit",
            jurisdiction: "city",
            state: "PA",
            authority: authority === "Bethlehem City" ? "Bethlehem Health Bureau" : authority,
            description: "Plan review, inspection and operating permit for food service.",
            frequency: "ongoing",
            cost: { basis: "varies", currency: "USD" },
            url: direct ? [direct, directory] : [directory],
            reason: "Industry is restaurant / food service",
          },
        ]
      : [];
  },
};
