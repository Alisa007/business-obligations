// Per-state files of duties that apply to any business operating in the state; edit data/duties/*.json, then list the file here.
import AK from "../../data/duties/AK.json";
import AL from "../../data/duties/AL.json";
import AR from "../../data/duties/AR.json";
import AZ from "../../data/duties/AZ.json";
import CA from "../../data/duties/CA.json";
import CO from "../../data/duties/CO.json";
import CT from "../../data/duties/CT.json";
import DC from "../../data/duties/DC.json";
import DE from "../../data/duties/DE.json";
import FL from "../../data/duties/FL.json";
import GA from "../../data/duties/GA.json";
import HI from "../../data/duties/HI.json";
import IA from "../../data/duties/IA.json";
import ID from "../../data/duties/ID.json";
import IL from "../../data/duties/IL.json";
import IN from "../../data/duties/IN.json";
import KS from "../../data/duties/KS.json";
import KY from "../../data/duties/KY.json";
import LA from "../../data/duties/LA.json";
import MA from "../../data/duties/MA.json";
import MD from "../../data/duties/MD.json";
import ME from "../../data/duties/ME.json";
import MI from "../../data/duties/MI.json";
import MN from "../../data/duties/MN.json";
import MO from "../../data/duties/MO.json";
import MS from "../../data/duties/MS.json";
import MT from "../../data/duties/MT.json";
import NC from "../../data/duties/NC.json";
import ND from "../../data/duties/ND.json";
import NE from "../../data/duties/NE.json";
import NH from "../../data/duties/NH.json";
import NJ from "../../data/duties/NJ.json";
import NM from "../../data/duties/NM.json";
import NV from "../../data/duties/NV.json";
import NY from "../../data/duties/NY.json";
import OH from "../../data/duties/OH.json";
import OK from "../../data/duties/OK.json";
import OR from "../../data/duties/OR.json";
import PA from "../../data/duties/PA.json";
import RI from "../../data/duties/RI.json";
import SC from "../../data/duties/SC.json";
import SD from "../../data/duties/SD.json";
import TN from "../../data/duties/TN.json";
import TX from "../../data/duties/TX.json";
import UT from "../../data/duties/UT.json";
import VA from "../../data/duties/VA.json";
import VT from "../../data/duties/VT.json";
import WA from "../../data/duties/WA.json";
import WI from "../../data/duties/WI.json";
import WV from "../../data/duties/WV.json";
import WY from "../../data/duties/WY.json";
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
import { items } from "./stored";
import type { LocalItem } from "./types";

/** Obligations a state places on any business operating there (unclaimed property reporting, ...), by state code. */
export const DUTY_ITEMS: Record<string, LocalItem[]> = {
  AK: /* @__PURE__ */ items("AK", AK, AK_SOURCES),
  AL: /* @__PURE__ */ items("AL", AL, AL_SOURCES),
  AR: /* @__PURE__ */ items("AR", AR, AR_SOURCES),
  AZ: /* @__PURE__ */ items("AZ", AZ, AZ_SOURCES),
  CA: /* @__PURE__ */ items("CA", CA, CA_SOURCES),
  CO: /* @__PURE__ */ items("CO", CO, CO_SOURCES),
  CT: /* @__PURE__ */ items("CT", CT, CT_SOURCES),
  DC: /* @__PURE__ */ items("DC", DC, DC_SOURCES),
  DE: /* @__PURE__ */ items("DE", DE, DE_SOURCES),
  FL: /* @__PURE__ */ items("FL", FL, FL_SOURCES),
  GA: /* @__PURE__ */ items("GA", GA, GA_SOURCES),
  HI: /* @__PURE__ */ items("HI", HI, HI_SOURCES),
  IA: /* @__PURE__ */ items("IA", IA, IA_SOURCES),
  ID: /* @__PURE__ */ items("ID", ID, ID_SOURCES),
  IL: /* @__PURE__ */ items("IL", IL, IL_SOURCES),
  IN: /* @__PURE__ */ items("IN", IN, IN_SOURCES),
  KS: /* @__PURE__ */ items("KS", KS, KS_SOURCES),
  KY: /* @__PURE__ */ items("KY", KY, KY_SOURCES),
  LA: /* @__PURE__ */ items("LA", LA, LA_SOURCES),
  MA: /* @__PURE__ */ items("MA", MA, MA_SOURCES),
  MD: /* @__PURE__ */ items("MD", MD, MD_SOURCES),
  ME: /* @__PURE__ */ items("ME", ME, ME_SOURCES),
  MI: /* @__PURE__ */ items("MI", MI, MI_SOURCES),
  MN: /* @__PURE__ */ items("MN", MN, MN_SOURCES),
  MO: /* @__PURE__ */ items("MO", MO, MO_SOURCES),
  MS: /* @__PURE__ */ items("MS", MS, MS_SOURCES),
  MT: /* @__PURE__ */ items("MT", MT, MT_SOURCES),
  NC: /* @__PURE__ */ items("NC", NC, NC_SOURCES),
  ND: /* @__PURE__ */ items("ND", ND, ND_SOURCES),
  NE: /* @__PURE__ */ items("NE", NE, NE_SOURCES),
  NH: /* @__PURE__ */ items("NH", NH, NH_SOURCES),
  NJ: /* @__PURE__ */ items("NJ", NJ, NJ_SOURCES),
  NM: /* @__PURE__ */ items("NM", NM, NM_SOURCES),
  NV: /* @__PURE__ */ items("NV", NV, NV_SOURCES),
  NY: /* @__PURE__ */ items("NY", NY, NY_SOURCES),
  OH: /* @__PURE__ */ items("OH", OH, OH_SOURCES),
  OK: /* @__PURE__ */ items("OK", OK, OK_SOURCES),
  OR: /* @__PURE__ */ items("OR", OR, OR_SOURCES),
  PA: /* @__PURE__ */ items("PA", PA, PA_SOURCES),
  RI: /* @__PURE__ */ items("RI", RI, RI_SOURCES),
  SC: /* @__PURE__ */ items("SC", SC, SC_SOURCES),
  SD: /* @__PURE__ */ items("SD", SD, SD_SOURCES),
  TN: /* @__PURE__ */ items("TN", TN, TN_SOURCES),
  TX: /* @__PURE__ */ items("TX", TX, TX_SOURCES),
  UT: /* @__PURE__ */ items("UT", UT, UT_SOURCES),
  VA: /* @__PURE__ */ items("VA", VA, VA_SOURCES),
  VT: /* @__PURE__ */ items("VT", VT, VT_SOURCES),
  WA: /* @__PURE__ */ items("WA", WA, WA_SOURCES),
  WI: /* @__PURE__ */ items("WI", WI, WI_SOURCES),
  WV: /* @__PURE__ */ items("WV", WV, WV_SOURCES),
  WY: /* @__PURE__ */ items("WY", WY, WY_SOURCES),
};
