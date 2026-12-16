import { evaluationDate } from "../changes";
import { normalizeCity, normalizeCounty } from "../names";
import type { ComplianceItem, ResolvedProfile } from "../types";

interface PermitOffice {
  authority: string;
  jurisdiction: "county" | "city" | "state";
  url: string[];
  renewalRrule?: string;
  standardFee?: readonly [number, number] | readonly [];
  feeThrough?: string;
  feeNote?: string;
  renewalPenalty?: string;
}

// MCL 289.4109: expiry is not a license-issuance anniversary. A fixed expiry
// does not establish that a user has a license or should receive a calendar event.
export const michiganFixedExpiry = {
  frequency: "ongoing",
  deadline: "Annual licenses expire April 30.",
} as const;

const paCountyOffices: Readonly<Record<string, PermitOffice>> = {
  allegheny: {
    authority: "Allegheny County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.alleghenycounty.us/Services/Health-Department/Food-Safety/Restaurants-Retail-Shared-Kitchen-Users-and-Manufacturers",
    ],
  },
  bucks: {
    authority: "Bucks County Department of Health",
    jurisdiction: "county",
    url: ["https://www.buckscounty.gov/473/Retail-Food-Facility-Program"],
  },
  chester: {
    authority: "Chester County Health Department",
    jurisdiction: "county",
    url: ["https://www.chesco.org/886/Eat-Drink-Establishments"],
  },
  erie: {
    authority: "Erie County Department of Health",
    jurisdiction: "county",
    url: [
      "https://eriecountypa.gov/departments/licenses/health-department-specific/restaurants-groceries-and-events/",
    ],
  },
  montgomery: {
    authority: "Montgomery County Office of Public Health",
    jurisdiction: "county",
    url: ["https://assets.montgomerycountypa.gov/files/2026-03/Plan%20Review%20Packet.pdf"],
  },
  philadelphia: {
    authority: "Philadelphia Department of Licenses and Inspections",
    jurisdiction: "city",
    url: [
      "https://www.phila.gov/services/permits-violations-licenses/get-a-license/business-licenses/food-businesses/get-a-food-preparation-and-serving-license/",
      "https://www.phila.gov/departments/department-of-public-health/for-business-owners/food/",
    ],
  },
};

// Delaware County's environmental-health exclusions include food licensing. Never infer a
// county issuer from the county name alone: https://www.delcopa.gov/open-records
const delawareLocalOffices: Readonly<Record<string, { authority: string; url: string }>> = {
  "aston township": {
    authority: "Aston Township Board of Health",
    url: "https://astontownship.net/government/committees-boards-commissions/board-of-health/",
  },
  "clifton heights borough": {
    authority: "Clifton Heights Borough",
    url: "https://ecode360.com/16238421",
  },
  "lower chichester township": {
    authority: "Lower Chichester Township",
    url: "https://lowerchitwp.com/ordinances/business-code/",
  },
  "marple township": {
    authority: "Marple Township",
    url: "https://marpletwp.com/158/Code-Enforcement",
  },
  "ridley township": {
    authority: "Ridley Township Health Officer",
    url: "https://www.ridleytwp.org/forms",
  },
  "springfield township": {
    authority: "Springfield Township Board of Health",
    url: "https://www.springfielddelco.org/license-applications/",
  },
  "thornbury township": {
    authority: "Thornbury Township Board of Health",
    url: "https://ecode360.com/41020127",
  },
  "upper chichester township": {
    authority: "Upper Chichester Township Health Officer",
    url: "https://www.upperchi.org/departments/license-and-inspection/",
  },
};

const eddystoneTransfer =
  "https://eddystoneborough.org/2026/09/22/delaware-county-to-begin-providing-enhanced-public-health-services-for-eddystone-borough/";
const middletownTransfer =
  "https://middletownpa.govoffice.com/uploads/dm/94394/DCHDMiddletown_Joint_Notice_December_2026_for_posting.pdf";
const countyFoodFacilities =
  "https://www.delcopa.gov/health/license-permits-inspections/food-protection/food-facilities";

function delawareCountyOffice(p: ResolvedProfile): PermitOffice | undefined {
  if (!p.city || p.inUnincorporatedArea === true) {
    return undefined;
  }
  const city = normalizeCity(p.city)
    .replace(/ twp$/, " township")
    .replace(/ boro$/, " borough");
  if (
    city === "eddystone" ||
    city === "eddystone borough" ||
    city === "middletown" ||
    city === "middletown township"
  ) {
    const eddystone = city.startsWith("eddystone");
    const transfer = eddystone ? eddystoneTransfer : middletownTransfer;
    const date = evaluationDate();
    const effective = eddystone ? "2026-10-01" : "2027-01-01";
    return date && date < effective
      ? {
          authority: eddystone
            ? "Eddystone Borough Board of Health"
            : "Middletown Township Health Department",
          jurisdiction: "city",
          url: [
            eddystone
              ? "https://ecode360.com/12350241"
              : "https://middletowndelcopa.gov/index.asp?SEC=E0DE40F3-B73D-425E-9E0F-9428682D4A95",
            transfer,
          ],
        }
      : {
          authority: "Delaware County Health Department",
          jurisdiction: "county",
          url: [countyFoodFacilities, transfer],
        };
  }
  const key = [city, `${city} township`, `${city} borough`].find((name) =>
    Object.hasOwn(delawareLocalOffices, name),
  );
  const office = key ? delawareLocalOffices[key] : undefined;
  return office ? { authority: office.authority, jurisdiction: "city", url: [office.url] } : undefined;
}

const goHealthFoodPermits =
  "https://www.geneseeny.gov/gohealth/Home/Programs-and-Services/Environmental-Health/Permitted-Facilities";

const genevaFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Geneva District Office",
  jurisdiction: "state",
  url: ["https://www.ontariocountyny.gov/196/Environmental-Health"],
};

const nyDistrictDirectory = "https://healthweb-back.health.ny.gov/environmental/water/drinking/distphn.htm";

const cantonFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Canton District Office",
  jurisdiction: "state",
  url: [nyDistrictDirectory],
};

const glensFallsFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Glens Falls District Office",
  jurisdiction: "state",
  url: [nyDistrictDirectory],
};

const herkimerFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Herkimer District Office",
  jurisdiction: "state",
  url: [nyDistrictDirectory],
};

const hornellFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Hornell District Office",
  jurisdiction: "state",
  url: ["https://www.steubencountyny.gov/296/Environmental-Services"],
};

const middletownFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Middletown District Office",
  jurisdiction: "state",
  url: ["https://healthweb-back.health.ny.gov/press/releases/2023/2023-03-13_new_office_location.htm"],
};

const oneontaFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Oneonta District Office",
  jurisdiction: "state",
  url: [nyDistrictDirectory],
};

const saranacLakeFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Saranac Lake District Office",
  jurisdiction: "state",
  url: ["https://health.essexcountyny.gov/about-us/"],
};

const watertownFoodPermitOffice: PermitOffice = {
  authority: "New York State Department of Health, Watertown District Office",
  jurisdiction: "state",
  url: [nyDistrictDirectory],
};

const nyCountyOffices: Readonly<Record<string, PermitOffice>> = {
  albany: {
    authority: "Albany County Department of Health",
    jurisdiction: "county",
    url: ["https://www.albanycountyny.gov/environmental-health-forms"],
  },
  allegany: {
    authority: "Allegany County Department of Health",
    jurisdiction: "county",
    url: ["https://www.alleganyco.gov/departments/health/environmental-health/"],
  },
  broome: {
    authority: "Broome County Health Department",
    jurisdiction: "county",
    url: ["https://broomecountyny.gov/eh/food/"],
  },
  cattaraugus: {
    authority: "Cattaraugus County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.cattco.gov/health/services/environmental/activities-requiring-permits/public-food-service",
    ],
  },
  cayuga: {
    authority: "Cayuga County Environmental Health Division",
    jurisdiction: "county",
    url: ["https://www.cayugacounty.gov/439/Food-Program"],
  },
  chautauqua: {
    authority: "Chautauqua County Health Department",
    jurisdiction: "county",
    url: ["https://chautauquacountyny.gov/environmental-health/permitting"],
  },
  chemung: {
    authority: "Chemung County Environmental Health Services",
    jurisdiction: "county",
    url: ["https://www.chemungcountyny.gov/937/New-or-Prospective-Food-Service-Operator"],
  },
  chenango: {
    authority: "Chenango County Division of Environmental Health",
    jurisdiction: "county",
    url: ["https://www.chenangocountyny.gov/310/Food-Service-Establishments"],
  },
  clinton: {
    authority: "Clinton County Health Department",
    jurisdiction: "county",
    url: ["https://clintoncountyny.gov/index.php/health/businesses/food-service-establishments"],
  },
  columbia: {
    authority: "Columbia County Department of Health",
    jurisdiction: "county",
    url: [
      "https://www.columbiacountyny.gov/DocumentCenter/View/2795/Application-Packet---Full-Service-Food-9-29-26",
    ],
  },
  cortland: {
    authority: "Cortland County Environmental Health",
    jurisdiction: "county",
    url: ["https://www.cortlandcountyny.gov/527/Forms-Applications"],
  },
  delaware: oneontaFoodPermitOffice,
  dutchess: {
    authority: "Dutchess County Department of Health",
    jurisdiction: "county",
    url: ["https://apps.dutchessny.gov/health-permits"],
  },
  erie: {
    authority: "Erie County Department of Health",
    jurisdiction: "county",
    url: ["https://www3.erie.gov/envhealth/how-open-food-service-establishment"],
  },
  essex: saranacLakeFoodPermitOffice,
  franklin: saranacLakeFoodPermitOffice,
  fulton: herkimerFoodPermitOffice,
  genesee: {
    authority: "Genesee County Health Department",
    jurisdiction: "county",
    url: [goHealthFoodPermits],
  },
  greene: oneontaFoodPermitOffice,
  hamilton: saranacLakeFoodPermitOffice,
  herkimer: herkimerFoodPermitOffice,
  jefferson: watertownFoodPermitOffice,
  lewis: watertownFoodPermitOffice,
  livingston: {
    authority: "Livingston County Department of Health",
    jurisdiction: "county",
    url: ["https://www.livingstoncountyny.gov/1016/Restaurant-Operators"],
  },
  madison: {
    authority: "Madison County Public Health",
    jurisdiction: "county",
    url: ["https://www.madisoncounty.ny.gov/454/Permanent-Restaurants"],
  },
  monroe: {
    authority: "Monroe County Department of Public Health",
    jurisdiction: "county",
    url: ["https://www.monroecounty.gov/eh-food"],
  },
  montgomery: herkimerFoodPermitOffice,
  nassau: {
    authority: "Nassau County Department of Health",
    jurisdiction: "county",
    url: ["https://www.nassaucountyny.gov/3029/Food-Protection"],
  },
  niagara: {
    authority: "Niagara County Department of Health",
    jurisdiction: "county",
    url: [
      "https://downloads.niagaracounty.gov/departments/a-f/environmental_health/food_protection_information/index.php",
    ],
  },
  oneida: {
    authority: "Oneida County Health Department",
    jurisdiction: "county",
    url: ["https://oneidacountyny.gov/business/"],
  },
  onondaga: {
    authority: "Onondaga County Health Department",
    jurisdiction: "county",
    url: ["https://onondaga.gov/health-env/food-protection/"],
  },
  ontario: genevaFoodPermitOffice,
  orange: {
    authority: "Orange County Department of Health",
    jurisdiction: "county",
    url: ["https://www.orangecountyny.gov/539/Applications-Forms-Permits-Documents"],
  },
  orleans: {
    authority: "Orleans County Health Department",
    jurisdiction: "county",
    url: [goHealthFoodPermits],
  },
  oswego: {
    authority: "Oswego County Department of Health",
    jurisdiction: "county",
    url: [
      "https://cms3.revize.com/revize/oswegonyhealth/Env/Food/Food%20Service%20Application_Fillable%20Form.pdf",
    ],
  },
  otsego: oneontaFoodPermitOffice,
  putnam: {
    authority: "Putnam County Department of Health",
    jurisdiction: "county",
    url: ["https://putnamcountyny.gov/health/environmental"],
  },
  rensselaer: {
    authority: "Rensselaer County Department of Health",
    jurisdiction: "county",
    url: ["https://www.renscony.gov/253/Food-Service-Sanitation"],
  },
  saratoga: {
    authority: "Saratoga County Department of Health",
    jurisdiction: "county",
    url: ["https://www.saratogacountyny.gov/departments/health/environmental/food-service-establishments/"],
  },
  schenectady: {
    authority: "Schenectady County Environmental Health Division",
    jurisdiction: "county",
    url: ["https://www.schenectadycountyny.gov/envi-health/permits"],
  },
  schuyler: hornellFoodPermitOffice,
  "st lawrence": cantonFoodPermitOffice,
  seneca: {
    authority: "Seneca County Health Department",
    jurisdiction: "county",
    url: ["https://senecacountyhealthny.gov/forms/DOH_3915_Appl_for_Permit_to_Operate-ADA.pdf"],
  },
  steuben: hornellFoodPermitOffice,
  suffolk: {
    authority: "Suffolk County Department of Health Services",
    jurisdiction: "county",
    url: ["https://suffolkcountyny.gov/Departments/Health-Services/Public-Health-Protection/Food-Protection"],
  },
  sullivan: middletownFoodPermitOffice,
  tioga: {
    authority: "Tioga County Public Health",
    jurisdiction: "county",
    url: ["https://tiogacountyny.gov/programs-agencies/food-service-establishments/"],
  },
  tompkins: {
    authority: "Tompkins County Whole Health",
    jurisdiction: "county",
    url: ["https://www.tompkinscountyny.gov/All-Departments/Whole-Health/EH/Food-Program"],
  },
  ulster: {
    authority: "Ulster County Department of Health",
    jurisdiction: "county",
    url: [
      "https://www.ulstercountyny.gov/Departments/Health/Environmental-Health-Division/Food-Safety/Food-Service-Permits",
    ],
  },
  warren: glensFallsFoodPermitOffice,
  washington: glensFallsFoodPermitOffice,
  wayne: genevaFoodPermitOffice,
  wyoming: {
    authority: "Wyoming County Health Department, Environmental Health",
    jurisdiction: "county",
    url: ["https://www.wyomingcountyny.gov/239/Food-Service"],
  },
  yates: genevaFoodPermitOffice,
};

const barryEaton: PermitOffice = {
  authority: "Barry-Eaton District Health Department",
  jurisdiction: "county",
  url: [
    "https://barryeatonhealth.org/restaurants-and-other-food-establishments/",
    "https://barryeatonhealth.org/wp-content/uploads/2026/10/FY27-EH-Fee-Schedule-1.pdf",
  ],
  standardFee: [795, 1328],
};
const branchHillsdaleStJoseph: PermitOffice = {
  authority: "Branch-Hillsdale-St. Joseph Community Health Agency",
  jurisdiction: "county",
  url: ["https://bhsj.org/food-service/"],
};
const centralMichigan: PermitOffice = {
  authority: "Central Michigan District Health Department",
  jurisdiction: "county",
  url: [
    "https://www.cmdhd.org/planreview",
    "https://www.cmdhd.org/_files/ugd/03d0c9_c42199261e83490aae535ab36c9917d0.pdf",
  ],
  standardFee: [410, 725],
};
const northwestMichigan: PermitOffice = {
  authority: "Health Department of Northwest Michigan",
  jurisdiction: "county",
  url: [
    "https://nwhealth.org/food-safety/",
    "https://nwhealth.org/wp-content/uploads/2026/09/EH-74-2026-Fee-Schedule-Antrim-Charlevoix-and-Emmet.pdf",
  ],
  standardFee: [675, 675],
};
const otsegoOffice: PermitOffice = {
  ...northwestMichigan,
  url: [
    northwestMichigan.url[0]!,
    "https://nwhealth.org/wp-content/uploads/2026/09/EH-74-2026-Fee-Schedule-Otsego-2.pdf",
  ],
  standardFee: [720, 720],
};
const benzieLeelanau: PermitOffice = {
  authority: "Benzie-Leelanau District Health Department",
  jurisdiction: "county",
  url: [
    "https://www.bldhd.org/food-service/",
    "https://bldhd.org/media/uploads/Environmental%20Health%20Form/bldhd_fy_2027_eh_fee_schedule_1.pdf",
  ],
  standardFee: [385, 730],
  renewalPenalty: "The schedule lists a 50% annual late fee.",
};
const vanBurenCass: PermitOffice = {
  authority: "Van Buren/Cass District Health Department",
  jurisdiction: "county",
  url: [
    "https://vbcassdhd.org/environmental-health/food-service-licensing/",
    "https://vbcassdhd.org/environmental-health/",
  ],
  standardFee: [460, 460],
};
const districtTen: PermitOffice = {
  authority: "District Health Department #10",
  jurisdiction: "county",
  url: [
    "https://www.dhd10.org/environmental-health/food-service/establishment-licenses/",
    "https://www.dhd10.org/environmental-health/fee-schedule/",
  ],
  standardFee: [600, 600],
};
const ottawa: PermitOffice = {
  authority: "Ottawa County Department of Public Health",
  jurisdiction: "county",
  url: ["https://miottawa.org/health/environmental/food-services/food-service-licenses/"],
};
const jackson: PermitOffice = {
  authority: "Jackson County Health Department",
  jurisdiction: "county",
  url: ["https://mijackson.org/1150/Plan-ReviewLicensing-for-Restaurants"],
  renewalRrule: "FREQ=YEARLY;BYMONTH=4;BYMONTHDAY=30",
};

const oakland: PermitOffice = {
  authority: "Oakland County Health Division",
  jurisdiction: "county",
  url: [
    "https://www.oaklandcountymi.gov/community/health/public-health-services/environmental-health/food-safety",
  ],
  standardFee: [371, 504],
};

const midDistrict: PermitOffice = {
  authority: "Mid-Michigan District Health Department",
  jurisdiction: "county",
  url: [
    "https://www.mmdhd.org/food-program-licensing/",
    "https://www.mmdhd.org/wp-content/uploads/2026/10/26-27-fee-schedule-basic-for-website.pdf",
    "https://www.michigan.gov/mdard/licensing/food/service",
  ],
  standardFee: [],
};
const westDistrict: PermitOffice = {
  authority: "Western Upper Peninsula Health Department",
  jurisdiction: "county",
  url: [
    "https://www.wupdhd.org/fixed-food-establishments/",
    "https://www.wupdhd.org/food-service-establishment-fee-schedule/",
  ],
  standardFee: [380, 680],
};
const shiawassee: PermitOffice = {
  authority: "Shiawassee County Health Department",
  jurisdiction: "county",
  url: [
    "https://shiawasseechd.net/environmental-health-fees/",
    "https://shiawasseechd.net/wp-content/uploads/Fee-Schedule.pdf",
  ],
  standardFee: [401, 932],
  feeThrough: "2026-12-31",
};
const tuscola: PermitOffice = {
  authority: "Tuscola County Health Department",
  jurisdiction: "county",
  url: [
    "https://www.tchd.us/food-service",
    "https://www.tchd.us/_files/ugd/be6960_c7a9ec773c6f4f3b9f6912704599716e.pdf",
  ],
  standardFee: [569, 653],
};
const kalamazoo: PermitOffice = {
  authority: "Kalamazoo County Health and Community Services",
  jurisdiction: "county",
  url: [
    "https://www.kalcounty.gov/280/Plan-Review",
    "https://www.kalcounty.gov/DocumentCenter/View/5787/EH-UPDATED-Fee-Schedule-2026-PDF",
  ],
  standardFee: [640, 640],
};
const macomb: PermitOffice = {
  authority: "Macomb County Health Department",
  jurisdiction: "county",
  url: [
    "https://www.macombgov.org/departments/health-department/environmental-health-services/food-safety-program/food-0",
    "https://www.macombgov.org/departments/health-department/environmental-health-services/fee-schedule",
  ],
  standardFee: [437, 763],
  feeThrough: "2026-12-31",
};
const detroit: PermitOffice = {
  authority: "Detroit Health Department",
  jurisdiction: "city",
  url: [
    "https://detroitmi.gov/departments/detroit-health-department/programs-and-services/food-safety/opening-or-purchasing-new-restaurant",
    "https://detroitmi.gov/document/2026-2027-fee-schedule",
  ],
  standardFee: [498, 663],
};

const deltaMenominee: PermitOffice = {
  authority: "Public Health, Delta & Menominee Counties",
  jurisdiction: "county",
  url: [
    "https://phdm.org/departments/environmental_health/food_service_sanitation/index.php",
    "https://phdm.org/departments/environmental_health/fees.php",
  ],
  standardFee: [287, 727],
  renewalPenalty: "The schedule lists a 50% annual late fee.",
};
const districtTwo: PermitOffice = {
  authority: "District Health Department No. 2",
  jurisdiction: "county",
  url: ["https://www.dhd2.org/food-establishments-and-stfus/"],
  standardFee: [],
};
const districtFour: PermitOffice = {
  authority: "District Health Department No. 4",
  jurisdiction: "county",
  url: [
    "https://www.dhd4.org/food-establishments-and-tfus",
    "https://www.dhd4.org/permit-application-forms-and-fees",
  ],
  standardFee: [600, 600],
};
const lmas: PermitOffice = {
  authority: "Luce-Mackinac-Alger-Schoolcraft District Health Department",
  jurisdiction: "county",
  url: ["https://www.lmasdhd.org/environmental-health/food-service/"],
  standardFee: [],
};
const sanilac: PermitOffice = {
  authority: "Sanilac County Health Department",
  jurisdiction: "county",
  url: ["https://cms2.revize.com/revize/sanilac/2026%20EH%20Fees.pdf"],
  standardFee: [],
  feeNote: "Full service: $773 new license; $654 renewal. Other risk classes have separate fees.",
};
const fixedMichiganOffices: Readonly<Record<string, PermitOffice>> = {
  alcona: districtTwo,
  iosco: districtTwo,
  ogemaw: districtTwo,
  oscoda: districtTwo,
  alpena: districtFour,
  cheboygan: districtFour,
  montmorency: districtFour,
  "presque isle": districtFour,
  alger: lmas,
  luce: lmas,
  mackinac: lmas,
  schoolcraft: lmas,
  delta: deltaMenominee,
  menominee: deltaMenominee,
  sanilac,
  baraga: westDistrict,
  gogebic: westDistrict,
  houghton: westDistrict,
  keweenaw: westDistrict,
  berrien: {
    authority: "Berrien County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.berriencountymi.gov/768/Restaurants",
      "https://www.berriencountymi.gov/DocumentCenter/View/23485/2026-Environmental-Health-Fee-Schedule-PDF",
    ],
    standardFee: [510, 610],
    renewalPenalty: "The 2026 schedule lists a $20 weekly late application fee.",
  },
  "grand traverse": {
    authority: "Grand Traverse County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.gtcountymi.gov/1627/Food-Safety",
      "https://www.gtcountymi.gov/DocumentCenter/View/24533/2026-Food-Service-Fee-Schedule",
    ],
    standardFee: [450, 650],
    renewalPenalty: "The 2026 schedule lists $100 per month after the two-week grace period.",
  },
  lenawee: {
    authority: "Lenawee County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.lenawee.mi.us/192/Food-Service",
      "https://www.lenawee.mi.us/DocumentCenter/View/1371/Environmental-Health-Fee-Schedule",
    ],
    standardFee: [423, 533],
    renewalPenalty: "Apply the renewal late fees in the county’s applicable schedule.",
  },
  midland: {
    authority: "Midland County Environmental Health",
    jurisdiction: "county",
    url: [
      "https://midlandcountymi.gov/index.php?section=EH-Restaurants",
      "https://midlandcountymi.gov/corecode/uploads/document6/uploaded_pdfs/corecode/2026%20EH%20Fee%20Schedule%20%281%29_1219.pdf",
    ],
    standardFee: [355, 580],
    renewalPenalty: "The 2026 schedule lists $5 per calendar day after expiration.",
  },
  monroe: {
    authority: "Monroe County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.co.monroe.mi.us/456/Restaurant-Owners",
      "https://www.co.monroe.mi.us/DocumentCenter/View/6256/Food-service-Fee-Chart-2025-w-codes",
    ],
    standardFee: [383, 518],
    renewalPenalty:
      "The linked food fee chart doubles the local fee for late renewal; state and education charges are not doubled.",
  },
  muskegon: {
    authority: "Muskegon County Public Health",
    jurisdiction: "county",
    url: [
      "https://co.muskegon.mi.us/996/Food-Service-Licensing",
      "https://co.muskegon.mi.us/DocumentCenter/View/3601/Food-Service-Sanitation-Program-Fees-PDF",
    ],
    standardFee: [605, 605],
  },
  oakland,
  saginaw: {
    authority: "Saginaw County Public Health",
    jurisdiction: "county",
    url: [
      "https://saginawcountypublichealth.gov/programs-services/environmental-health/food-service-sanitation/inspection-licensing-and-or-permits/",
      "https://saginawcountypublichealth.gov/programs-services/environmental-health/fee-schedule",
    ],
    standardFee: [575, 1085],
    renewalPenalty: "20% of the local base after April 30 through May 31, then an additional 10% per month.",
  },
  "st clair": {
    authority: "St. Clair County Health Department",
    jurisdiction: "county",
    url: [
      "https://stclaircounty.org/PageBuilder/scchd/Offices/760?pageparent=552",
      "https://stclaircounty.org/PageBuilder/scchd/Uploads/005%20EH%20Fee%20Schedule%20.pdf",
    ],
    standardFee: [400, 555],
    renewalPenalty: "The county lists $10 per day for late renewals received after April 30.",
  },
  washtenaw: {
    authority: "Washtenaw County Environmental Health Division",
    jurisdiction: "county",
    url: [
      "https://www.washtenaw.org/applications-forms-fees",
      "https://content.civicplus.com/api/assets/mi-washtenawcounty/3eeef8cc-6f60-4909-bd94-d75849c75535?cache=1800",
    ],
    standardFee: [504, 1333],
    renewalPenalty: "The 2026 schedule lists a cumulative $100 per week from the first Monday in May.",
  },
  clinton: midDistrict,
  gratiot: midDistrict,
  montcalm: midDistrict,
  ontonagon: westDistrict,
  shiawassee,
  tuscola,
  kalamazoo,
  macomb,
  antrim: northwestMichigan,
  arenac: centralMichigan,
  barry: barryEaton,
  benzie: benzieLeelanau,
  branch: branchHillsdaleStJoseph,
  cass: vanBurenCass,
  charlevoix: northwestMichigan,
  clare: centralMichigan,
  crawford: districtTen,
  eaton: barryEaton,
  emmet: northwestMichigan,
  gladwin: centralMichigan,
  hillsdale: branchHillsdaleStJoseph,
  isabella: centralMichigan,
  jackson: jackson,
  kalkaska: districtTen,
  lake: districtTen,
  leelanau: benzieLeelanau,
  manistee: districtTen,
  mason: districtTen,
  mecosta: districtTen,
  missaukee: districtTen,
  newaygo: districtTen,
  oceana: districtTen,
  osceola: centralMichigan,
  otsego: otsegoOffice,
  ottawa: ottawa,
  roscommon: centralMichigan,
  "st joseph": branchHillsdaleStJoseph,
  "van buren": vanBurenCass,
  wexford: districtTen,
};

export function fixedMichiganRestaurantOffice(p: ResolvedProfile): PermitOffice | undefined {
  if (
    p.state !== "MI" ||
    p.industry !== "restaurant" ||
    p.homeBased ||
    /^(7223|445)/.test(p.naics ?? "") ||
    p.activities?.some(
      (a) =>
        a.startsWith("mobile-food") ||
        a.startsWith("temporary-food") ||
        a === "community-event-food" ||
        a === "catering" ||
        ["food-truck", "food-cart", "compact-mobile-food", "cmfo", "cottage-food", "home-kitchen"].includes(
          a,
        ),
    )
  ) {
    return undefined;
  }
  const county = normalizeCounty(p.county);
  if (county === "wayne" && p.inUnincorporatedArea !== true && normalizeCity(p.city) === "detroit") {
    return detroit;
  }
  return Object.hasOwn(fixedMichiganOffices, county) ? fixedMichiganOffices[county] : undefined;
}

// Match only the reviewed built-in county licence entries, never a similarly titled custom item.
export function isMichiganCountyFoodLicense(id: string, county: string): boolean {
  const slug = normalizeCounty(county).replaceAll(" ", "-");
  return id === `${slug}-mi.food-license` || id === `${slug}-mi.food-service-license`;
}

export function michiganFixedRestaurantCost(
  office: PermitOffice | undefined,
  profile: ResolvedProfile,
): ComplianceItem["cost"] | undefined {
  if (!office?.standardFee) {
    return undefined;
  }
  const [min, max] = office.standardFee;
  if (profile.entityType === "nonprofit") {
    return { basis: "varies", currency: "USD", note: "See the county's nonprofit fee schedule." };
  }
  const note =
    office.feeNote ??
    "Standard year-round for-profit license. See the county schedule for separate fees and other rates.";
  if (
    min === undefined ||
    max === undefined ||
    (office.feeThrough && (evaluationDate() ?? "9999") > office.feeThrough)
  ) {
    return { basis: "varies", currency: "USD", note };
  }
  return min === max
    ? { basis: "flat", currency: "USD", amount: min, note }
    : { basis: "varies", currency: "USD", min, max, note };
}

export function michiganFixedRestaurantPenalty(
  office: PermitOffice | undefined,
  profile: ResolvedProfile,
): ComplianceItem["penalty"] {
  return office?.renewalPenalty && profile.entityType !== "nonprofit"
    ? { basis: "schedule", currency: "USD", note: office.renewalPenalty }
    : undefined;
}

const miCountyOffices: Readonly<Record<string, PermitOffice>> = {
  kalamazoo: {
    authority: "Kalamazoo County Health and Community Services",
    jurisdiction: "county",
    url: ["https://www.kalcounty.gov/280/Plan-Review"],
  },
  kent: {
    authority: "Kent County Health Department",
    jurisdiction: "county",
    url: ["https://www.kentcountymi.gov/618/Food-Safety-Services"],
  },
  macomb: {
    authority: "Macomb County Health Department",
    jurisdiction: "county",
    url: [
      "https://www.macombgov.org/departments/health-department/environmental-health-services/food-safety-program/food-0",
    ],
  },
  oakland,
  wayne: {
    authority: "Wayne County Environmental Health Section",
    jurisdiction: "county",
    url: [
      "https://www.waynecountymi.gov/Government/Departments/Health-Human-Veterans-Services/Public-Health/Environmental-Health/Food-Safety/Food-Service-Licensing",
    ],
  },
};

const iowaDial = "Iowa Department of Inspections, Appeals, and Licensing";
const iowaDirectory =
  "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";

export function restaurantPermitOffice(p: ResolvedProfile): PermitOffice | undefined {
  const county = p.county && normalizeCounty(p.county);
  if (!county) {
    return undefined;
  }
  if (
    p.state === "CA" &&
    county === "alameda" &&
    p.inUnincorporatedArea !== true &&
    normalizeCity(p.city) === "alameda"
  ) {
    return {
      authority: "Alameda County Environmental Health Department",
      jurisdiction: "county",
      url: ["https://health.alamedacountyca.gov/unit/food-safety/"],
    };
  }
  if (p.state === "MI") {
    if (county === "wayne" && p.inUnincorporatedArea !== true && normalizeCity(p.city) === "detroit") {
      return {
        authority: "Detroit Health Department",
        jurisdiction: "city",
        url: [
          "https://detroitmi.gov/departments/detroit-health-department/programs-and-services/food-safety/opening-or-purchasing-new-restaurant",
        ],
      };
    }
    return Object.hasOwn(miCountyOffices, county) ? miCountyOffices[county] : undefined;
  }
  if (p.state === "PA") {
    if (county === "delaware") {
      return delawareCountyOffice(p);
    }
    return Object.hasOwn(paCountyOffices, county) ? paCountyOffices[county] : undefined;
  }
  if (p.state === "NY") {
    return Object.hasOwn(nyCountyOffices, county) ? nyCountyOffices[county] : undefined;
  }
  if (p.state !== "IA") {
    return undefined;
  }
  switch (county) {
    case "jones":
      return {
        authority: "Linn County Public Health",
        jurisdiction: "county",
        url: [
          "https://www.linncountyiowa.gov/603/Food-Safety",
          "https://www.jonescountyiowa.gov/environmental_health/food_vending/",
        ],
      };
    case "washington":
      return {
        authority: "Washington County Environmental Health",
        jurisdiction: "county",
        url: ["https://washingtoncounty.iowa.gov/207/Food-Safety-for-Licensed-Establishments", iowaDirectory],
      };
    case "dubuque": {
      // Since October 2026 the city directs applicants to the state portal, but its local checklist only
      // applies inside the city. With an unresolved municipality, offer the state's jurisdiction directory.
      const city = p.city && normalizeCity(p.city);
      const inCity = p.inUnincorporatedArea !== true && (city === "dubuque" || city === "dubuque city");
      return {
        authority: iowaDial,
        jurisdiction: "state",
        url: inCity
          ? ["https://www.cityofdubuque.org/174/Food-License-Safety-and-Inspection", iowaDirectory]
          : [
              "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments",
              iowaDirectory,
            ],
      };
    }
    default:
      return undefined;
  }
}
