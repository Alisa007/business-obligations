// Generated list of per-state city files; edit data/cities/*.json, not this file.
import AK from "../../data/cities/AK.json";
import AL from "../../data/cities/AL.json";
import AR from "../../data/cities/AR.json";
import AZ from "../../data/cities/AZ.json";
import CA from "../../data/cities/CA.json";
import CO from "../../data/cities/CO.json";
import CT from "../../data/cities/CT.json";
import DC from "../../data/cities/DC.json";
import DE from "../../data/cities/DE.json";
import FL from "../../data/cities/FL.json";
import GA from "../../data/cities/GA.json";
import HI from "../../data/cities/HI.json";
import IA from "../../data/cities/IA.json";
import ID from "../../data/cities/ID.json";
import IL from "../../data/cities/IL.json";
import IN from "../../data/cities/IN.json";
import KS from "../../data/cities/KS.json";
import KY from "../../data/cities/KY.json";
import LA from "../../data/cities/LA.json";
import MA from "../../data/cities/MA.json";
import MD from "../../data/cities/MD.json";
import ME from "../../data/cities/ME.json";
import MI from "../../data/cities/MI.json";
import MN from "../../data/cities/MN.json";
import MO from "../../data/cities/MO.json";
import MS from "../../data/cities/MS.json";
import MT from "../../data/cities/MT.json";
import NC from "../../data/cities/NC.json";
import ND from "../../data/cities/ND.json";
import NE from "../../data/cities/NE.json";
import NH from "../../data/cities/NH.json";
import NJ from "../../data/cities/NJ.json";
import NM from "../../data/cities/NM.json";
import NV from "../../data/cities/NV.json";
import NY from "../../data/cities/NY.json";
import OH from "../../data/cities/OH.json";
import OK from "../../data/cities/OK.json";
import OR from "../../data/cities/OR.json";
import PA from "../../data/cities/PA.json";
import RI from "../../data/cities/RI.json";
import SC from "../../data/cities/SC.json";
import SD from "../../data/cities/SD.json";
import TN from "../../data/cities/TN.json";
import TX from "../../data/cities/TX.json";
import UT from "../../data/cities/UT.json";
import VA from "../../data/cities/VA.json";
import VT from "../../data/cities/VT.json";
import WA from "../../data/cities/WA.json";
import WI from "../../data/cities/WI.json";
import WV from "../../data/cities/WV.json";
import WY from "../../data/cities/WY.json";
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
import type { LocalJurisdiction } from "./types";

/** City rule seeds by state code. A state with no seeded cities has an empty list. */
export const CITIES: Record<string, LocalJurisdiction[]> = {
  AK: /* @__PURE__ */ places<LocalJurisdiction>("AK", AK, AK_SOURCES),
  AL: /* @__PURE__ */ places<LocalJurisdiction>("AL", AL, AL_SOURCES),
  AR: /* @__PURE__ */ places<LocalJurisdiction>("AR", AR, AR_SOURCES),
  AZ: /* @__PURE__ */ places<LocalJurisdiction>("AZ", AZ, AZ_SOURCES),
  CA: /* @__PURE__ */ places<LocalJurisdiction>("CA", CA, CA_SOURCES),
  CO: /* @__PURE__ */ places<LocalJurisdiction>("CO", CO, CO_SOURCES),
  CT: /* @__PURE__ */ places<LocalJurisdiction>("CT", CT, CT_SOURCES),
  DC: /* @__PURE__ */ places<LocalJurisdiction>("DC", DC, DC_SOURCES),
  DE: /* @__PURE__ */ places<LocalJurisdiction>("DE", DE, DE_SOURCES),
  FL: /* @__PURE__ */ places<LocalJurisdiction>("FL", FL, FL_SOURCES),
  GA: /* @__PURE__ */ places<LocalJurisdiction>("GA", GA, GA_SOURCES),
  HI: /* @__PURE__ */ places<LocalJurisdiction>("HI", HI, HI_SOURCES),
  IA: /* @__PURE__ */ places<LocalJurisdiction>("IA", IA, IA_SOURCES),
  ID: /* @__PURE__ */ places<LocalJurisdiction>("ID", ID, ID_SOURCES),
  IL: /* @__PURE__ */ places<LocalJurisdiction>("IL", IL, IL_SOURCES),
  IN: /* @__PURE__ */ places<LocalJurisdiction>("IN", IN, IN_SOURCES),
  KS: /* @__PURE__ */ places<LocalJurisdiction>("KS", KS, KS_SOURCES),
  KY: /* @__PURE__ */ places<LocalJurisdiction>("KY", KY, KY_SOURCES),
  LA: /* @__PURE__ */ places<LocalJurisdiction>("LA", LA, LA_SOURCES),
  MA: /* @__PURE__ */ places<LocalJurisdiction>("MA", MA, MA_SOURCES),
  MD: /* @__PURE__ */ places<LocalJurisdiction>("MD", MD, MD_SOURCES),
  ME: /* @__PURE__ */ places<LocalJurisdiction>("ME", ME, ME_SOURCES),
  MI: /* @__PURE__ */ places<LocalJurisdiction>("MI", MI, MI_SOURCES),
  MN: /* @__PURE__ */ places<LocalJurisdiction>("MN", MN, MN_SOURCES),
  MO: /* @__PURE__ */ places<LocalJurisdiction>("MO", MO, MO_SOURCES),
  MS: /* @__PURE__ */ places<LocalJurisdiction>("MS", MS, MS_SOURCES),
  MT: /* @__PURE__ */ places<LocalJurisdiction>("MT", MT, MT_SOURCES),
  NC: /* @__PURE__ */ places<LocalJurisdiction>("NC", NC, NC_SOURCES),
  ND: /* @__PURE__ */ places<LocalJurisdiction>("ND", ND, ND_SOURCES),
  NE: /* @__PURE__ */ places<LocalJurisdiction>("NE", NE, NE_SOURCES),
  NH: /* @__PURE__ */ places<LocalJurisdiction>("NH", NH, NH_SOURCES),
  NJ: /* @__PURE__ */ places<LocalJurisdiction>("NJ", NJ, NJ_SOURCES),
  NM: /* @__PURE__ */ places<LocalJurisdiction>("NM", NM, NM_SOURCES),
  NV: /* @__PURE__ */ places<LocalJurisdiction>("NV", NV, NV_SOURCES),
  NY: /* @__PURE__ */ places<LocalJurisdiction>("NY", NY, NY_SOURCES),
  OH: /* @__PURE__ */ places<LocalJurisdiction>("OH", OH, OH_SOURCES),
  OK: /* @__PURE__ */ places<LocalJurisdiction>("OK", OK, OK_SOURCES),
  OR: /* @__PURE__ */ places<LocalJurisdiction>("OR", OR, OR_SOURCES),
  PA: /* @__PURE__ */ places<LocalJurisdiction>("PA", PA, PA_SOURCES),
  RI: /* @__PURE__ */ places<LocalJurisdiction>("RI", RI, RI_SOURCES),
  SC: /* @__PURE__ */ places<LocalJurisdiction>("SC", SC, SC_SOURCES),
  SD: /* @__PURE__ */ places<LocalJurisdiction>("SD", SD, SD_SOURCES),
  TN: /* @__PURE__ */ places<LocalJurisdiction>("TN", TN, TN_SOURCES),
  TX: /* @__PURE__ */ places<LocalJurisdiction>("TX", TX, TX_SOURCES),
  UT: /* @__PURE__ */ places<LocalJurisdiction>("UT", UT, UT_SOURCES),
  VA: /* @__PURE__ */ places<LocalJurisdiction>("VA", VA, VA_SOURCES),
  VT: /* @__PURE__ */ places<LocalJurisdiction>("VT", VT, VT_SOURCES),
  WA: /* @__PURE__ */ places<LocalJurisdiction>("WA", WA, WA_SOURCES),
  WI: /* @__PURE__ */ places<LocalJurisdiction>("WI", WI, WI_SOURCES),
  WV: /* @__PURE__ */ places<LocalJurisdiction>("WV", WV, WV_SOURCES),
  WY: /* @__PURE__ */ places<LocalJurisdiction>("WY", WY, WY_SOURCES),
};
