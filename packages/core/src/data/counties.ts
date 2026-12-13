// Generated list of per-state county files; edit data/counties/*.json, not this file.
import AK from "../../data/counties/AK.json";
import AL from "../../data/counties/AL.json";
import AR from "../../data/counties/AR.json";
import AZ from "../../data/counties/AZ.json";
import CA from "../../data/counties/CA.json";
import CO from "../../data/counties/CO.json";
import CT from "../../data/counties/CT.json";
import DC from "../../data/counties/DC.json";
import DE from "../../data/counties/DE.json";
import FL from "../../data/counties/FL.json";
import GA from "../../data/counties/GA.json";
import HI from "../../data/counties/HI.json";
import IA from "../../data/counties/IA.json";
import ID from "../../data/counties/ID.json";
import IL from "../../data/counties/IL.json";
import IN from "../../data/counties/IN.json";
import KS from "../../data/counties/KS.json";
import KY from "../../data/counties/KY.json";
import LA from "../../data/counties/LA.json";
import MA from "../../data/counties/MA.json";
import MD from "../../data/counties/MD.json";
import ME from "../../data/counties/ME.json";
import MI from "../../data/counties/MI.json";
import MN from "../../data/counties/MN.json";
import MO from "../../data/counties/MO.json";
import MS from "../../data/counties/MS.json";
import MT from "../../data/counties/MT.json";
import NC from "../../data/counties/NC.json";
import ND from "../../data/counties/ND.json";
import NE from "../../data/counties/NE.json";
import NH from "../../data/counties/NH.json";
import NJ from "../../data/counties/NJ.json";
import NM from "../../data/counties/NM.json";
import NV from "../../data/counties/NV.json";
import NY from "../../data/counties/NY.json";
import OH from "../../data/counties/OH.json";
import OK from "../../data/counties/OK.json";
import OR from "../../data/counties/OR.json";
import PA from "../../data/counties/PA.json";
import RI from "../../data/counties/RI.json";
import SC from "../../data/counties/SC.json";
import SD from "../../data/counties/SD.json";
import TN from "../../data/counties/TN.json";
import TX from "../../data/counties/TX.json";
import UT from "../../data/counties/UT.json";
import VA from "../../data/counties/VA.json";
import VT from "../../data/counties/VT.json";
import WA from "../../data/counties/WA.json";
import WI from "../../data/counties/WI.json";
import WV from "../../data/counties/WV.json";
import WY from "../../data/counties/WY.json";
import AK_SOURCES from "../../data/sources/AK.json";
import AL_SOURCES from "../../data/sources/AL.json";
import AR_SOURCES from "../../data/sources/AR.json";
import AZ_SOURCES from "../../data/sources/AZ.json";
import CA_SOURCES from "../../data/sources/CA.json";
import CO_SOURCES from "../../data/sources/CO.json";
import CT_SOURCES from "../../data/sources/CT.json";
import DC_SOURCES from "../../data/sources/DC.json";
import DE_SOURCES from "../../data/sources/DE.json";
import FL_SOURCES from "../../data/sources/FL.json";
import GA_SOURCES from "../../data/sources/GA.json";
import HI_SOURCES from "../../data/sources/HI.json";
import IA_SOURCES from "../../data/sources/IA.json";
import ID_SOURCES from "../../data/sources/ID.json";
import IL_SOURCES from "../../data/sources/IL.json";
import IN_SOURCES from "../../data/sources/IN.json";
import KS_SOURCES from "../../data/sources/KS.json";
import KY_SOURCES from "../../data/sources/KY.json";
import LA_SOURCES from "../../data/sources/LA.json";
import MA_SOURCES from "../../data/sources/MA.json";
import MD_SOURCES from "../../data/sources/MD.json";
import ME_SOURCES from "../../data/sources/ME.json";
import MI_SOURCES from "../../data/sources/MI.json";
import MN_SOURCES from "../../data/sources/MN.json";
import MO_SOURCES from "../../data/sources/MO.json";
import MS_SOURCES from "../../data/sources/MS.json";
import MT_SOURCES from "../../data/sources/MT.json";
import NC_SOURCES from "../../data/sources/NC.json";
import ND_SOURCES from "../../data/sources/ND.json";
import NE_SOURCES from "../../data/sources/NE.json";
import NH_SOURCES from "../../data/sources/NH.json";
import NJ_SOURCES from "../../data/sources/NJ.json";
import NM_SOURCES from "../../data/sources/NM.json";
import NV_SOURCES from "../../data/sources/NV.json";
import NY_SOURCES from "../../data/sources/NY.json";
import OH_SOURCES from "../../data/sources/OH.json";
import OK_SOURCES from "../../data/sources/OK.json";
import OR_SOURCES from "../../data/sources/OR.json";
import PA_SOURCES from "../../data/sources/PA.json";
import RI_SOURCES from "../../data/sources/RI.json";
import SC_SOURCES from "../../data/sources/SC.json";
import SD_SOURCES from "../../data/sources/SD.json";
import TN_SOURCES from "../../data/sources/TN.json";
import TX_SOURCES from "../../data/sources/TX.json";
import UT_SOURCES from "../../data/sources/UT.json";
import VA_SOURCES from "../../data/sources/VA.json";
import VT_SOURCES from "../../data/sources/VT.json";
import WA_SOURCES from "../../data/sources/WA.json";
import WI_SOURCES from "../../data/sources/WI.json";
import WV_SOURCES from "../../data/sources/WV.json";
import WY_SOURCES from "../../data/sources/WY.json";
import { places } from "./stored";
import type { CountyJurisdiction } from "./types";

/** County rule seeds by state code. A state with no seeded counties has an empty list. */
export const COUNTIES: Record<string, CountyJurisdiction[]> = {
  AK: /* @__PURE__ */ places<CountyJurisdiction>("AK", AK, AK_SOURCES),
  AL: /* @__PURE__ */ places<CountyJurisdiction>("AL", AL, AL_SOURCES),
  AR: /* @__PURE__ */ places<CountyJurisdiction>("AR", AR, AR_SOURCES),
  AZ: /* @__PURE__ */ places<CountyJurisdiction>("AZ", AZ, AZ_SOURCES),
  CA: /* @__PURE__ */ places<CountyJurisdiction>("CA", CA, CA_SOURCES),
  CO: /* @__PURE__ */ places<CountyJurisdiction>("CO", CO, CO_SOURCES),
  CT: /* @__PURE__ */ places<CountyJurisdiction>("CT", CT, CT_SOURCES),
  DC: /* @__PURE__ */ places<CountyJurisdiction>("DC", DC, DC_SOURCES),
  DE: /* @__PURE__ */ places<CountyJurisdiction>("DE", DE, DE_SOURCES),
  FL: /* @__PURE__ */ places<CountyJurisdiction>("FL", FL, FL_SOURCES),
  GA: /* @__PURE__ */ places<CountyJurisdiction>("GA", GA, GA_SOURCES),
  HI: /* @__PURE__ */ places<CountyJurisdiction>("HI", HI, HI_SOURCES),
  IA: /* @__PURE__ */ places<CountyJurisdiction>("IA", IA, IA_SOURCES),
  ID: /* @__PURE__ */ places<CountyJurisdiction>("ID", ID, ID_SOURCES),
  IL: /* @__PURE__ */ places<CountyJurisdiction>("IL", IL, IL_SOURCES),
  IN: /* @__PURE__ */ places<CountyJurisdiction>("IN", IN, IN_SOURCES),
  KS: /* @__PURE__ */ places<CountyJurisdiction>("KS", KS, KS_SOURCES),
  KY: /* @__PURE__ */ places<CountyJurisdiction>("KY", KY, KY_SOURCES),
  LA: /* @__PURE__ */ places<CountyJurisdiction>("LA", LA, LA_SOURCES),
  MA: /* @__PURE__ */ places<CountyJurisdiction>("MA", MA, MA_SOURCES),
  MD: /* @__PURE__ */ places<CountyJurisdiction>("MD", MD, MD_SOURCES),
  ME: /* @__PURE__ */ places<CountyJurisdiction>("ME", ME, ME_SOURCES),
  MI: /* @__PURE__ */ places<CountyJurisdiction>("MI", MI, MI_SOURCES),
  MN: /* @__PURE__ */ places<CountyJurisdiction>("MN", MN, MN_SOURCES),
  MO: /* @__PURE__ */ places<CountyJurisdiction>("MO", MO, MO_SOURCES),
  MS: /* @__PURE__ */ places<CountyJurisdiction>("MS", MS, MS_SOURCES),
  MT: /* @__PURE__ */ places<CountyJurisdiction>("MT", MT, MT_SOURCES),
  NC: /* @__PURE__ */ places<CountyJurisdiction>("NC", NC, NC_SOURCES),
  ND: /* @__PURE__ */ places<CountyJurisdiction>("ND", ND, ND_SOURCES),
  NE: /* @__PURE__ */ places<CountyJurisdiction>("NE", NE, NE_SOURCES),
  NH: /* @__PURE__ */ places<CountyJurisdiction>("NH", NH, NH_SOURCES),
  NJ: /* @__PURE__ */ places<CountyJurisdiction>("NJ", NJ, NJ_SOURCES),
  NM: /* @__PURE__ */ places<CountyJurisdiction>("NM", NM, NM_SOURCES),
  NV: /* @__PURE__ */ places<CountyJurisdiction>("NV", NV, NV_SOURCES),
  NY: /* @__PURE__ */ places<CountyJurisdiction>("NY", NY, NY_SOURCES),
  OH: /* @__PURE__ */ places<CountyJurisdiction>("OH", OH, OH_SOURCES),
  OK: /* @__PURE__ */ places<CountyJurisdiction>("OK", OK, OK_SOURCES),
  OR: /* @__PURE__ */ places<CountyJurisdiction>("OR", OR, OR_SOURCES),
  PA: /* @__PURE__ */ places<CountyJurisdiction>("PA", PA, PA_SOURCES),
  RI: /* @__PURE__ */ places<CountyJurisdiction>("RI", RI, RI_SOURCES),
  SC: /* @__PURE__ */ places<CountyJurisdiction>("SC", SC, SC_SOURCES),
  SD: /* @__PURE__ */ places<CountyJurisdiction>("SD", SD, SD_SOURCES),
  TN: /* @__PURE__ */ places<CountyJurisdiction>("TN", TN, TN_SOURCES),
  TX: /* @__PURE__ */ places<CountyJurisdiction>("TX", TX, TX_SOURCES),
  UT: /* @__PURE__ */ places<CountyJurisdiction>("UT", UT, UT_SOURCES),
  VA: /* @__PURE__ */ places<CountyJurisdiction>("VA", VA, VA_SOURCES),
  VT: /* @__PURE__ */ places<CountyJurisdiction>("VT", VT, VT_SOURCES),
  WA: /* @__PURE__ */ places<CountyJurisdiction>("WA", WA, WA_SOURCES),
  WI: /* @__PURE__ */ places<CountyJurisdiction>("WI", WI, WI_SOURCES),
  WV: /* @__PURE__ */ places<CountyJurisdiction>("WV", WV, WV_SOURCES),
  WY: /* @__PURE__ */ places<CountyJurisdiction>("WY", WY, WY_SOURCES),
};
