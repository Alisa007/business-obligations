// Per-state files of employer mandates; edit data/employers/*.json, then list the file here.
import AL from "../../data/employers/AL.json";
import AZ from "../../data/employers/AZ.json";
import CA from "../../data/employers/CA.json";
import CO from "../../data/employers/CO.json";
import CT from "../../data/employers/CT.json";
import DE from "../../data/employers/DE.json";
import FL from "../../data/employers/FL.json";
import GA from "../../data/employers/GA.json";
import IL from "../../data/employers/IL.json";
import LA from "../../data/employers/LA.json";
import MD from "../../data/employers/MD.json";
import ME from "../../data/employers/ME.json";
import MN from "../../data/employers/MN.json";
import MS from "../../data/employers/MS.json";
import NC from "../../data/employers/NC.json";
import NJ from "../../data/employers/NJ.json";
import NV from "../../data/employers/NV.json";
import NY from "../../data/employers/NY.json";
import OR from "../../data/employers/OR.json";
import SC from "../../data/employers/SC.json";
import TN from "../../data/employers/TN.json";
import UT from "../../data/employers/UT.json";
import VA from "../../data/employers/VA.json";
import VT from "../../data/employers/VT.json";
import AL_SOURCES from "../../data/sources/AL.json";
import AZ_SOURCES from "../../data/sources/AZ.json";
import CA_SOURCES from "../../data/sources/CA.json";
import CO_SOURCES from "../../data/sources/CO.json";
import CT_SOURCES from "../../data/sources/CT.json";
import DE_SOURCES from "../../data/sources/DE.json";
import FL_SOURCES from "../../data/sources/FL.json";
import GA_SOURCES from "../../data/sources/GA.json";
import IL_SOURCES from "../../data/sources/IL.json";
import LA_SOURCES from "../../data/sources/LA.json";
import MD_SOURCES from "../../data/sources/MD.json";
import ME_SOURCES from "../../data/sources/ME.json";
import MN_SOURCES from "../../data/sources/MN.json";
import MS_SOURCES from "../../data/sources/MS.json";
import NC_SOURCES from "../../data/sources/NC.json";
import NJ_SOURCES from "../../data/sources/NJ.json";
import NV_SOURCES from "../../data/sources/NV.json";
import NY_SOURCES from "../../data/sources/NY.json";
import OR_SOURCES from "../../data/sources/OR.json";
import SC_SOURCES from "../../data/sources/SC.json";
import TN_SOURCES from "../../data/sources/TN.json";
import UT_SOURCES from "../../data/sources/UT.json";
import VA_SOURCES from "../../data/sources/VA.json";
import VT_SOURCES from "../../data/sources/VT.json";
import WA from "../../data/employers/WA.json";
import WA_SOURCES from "../../data/sources/WA.json";
import { items } from "./stored";
import type { LocalItem } from "./types";

/** Obligations a state places on employers by headcount (retirement plan registration, E-Verify, harassment training), by state code. */
export const EMPLOYER_ITEMS: Record<string, LocalItem[]> = {
  AL: /* @__PURE__ */ items("AL", AL, AL_SOURCES),
  AZ: /* @__PURE__ */ items("AZ", AZ, AZ_SOURCES),
  CA: /* @__PURE__ */ items("CA", CA, CA_SOURCES),
  CO: /* @__PURE__ */ items("CO", CO, CO_SOURCES),
  CT: /* @__PURE__ */ items("CT", CT, CT_SOURCES),
  DE: /* @__PURE__ */ items("DE", DE, DE_SOURCES),
  FL: /* @__PURE__ */ items("FL", FL, FL_SOURCES),
  GA: /* @__PURE__ */ items("GA", GA, GA_SOURCES),
  IL: /* @__PURE__ */ items("IL", IL, IL_SOURCES),
  LA: /* @__PURE__ */ items("LA", LA, LA_SOURCES),
  MD: /* @__PURE__ */ items("MD", MD, MD_SOURCES),
  ME: /* @__PURE__ */ items("ME", ME, ME_SOURCES),
  MN: /* @__PURE__ */ items("MN", MN, MN_SOURCES),
  MS: /* @__PURE__ */ items("MS", MS, MS_SOURCES),
  NC: /* @__PURE__ */ items("NC", NC, NC_SOURCES),
  NJ: /* @__PURE__ */ items("NJ", NJ, NJ_SOURCES),
  NV: /* @__PURE__ */ items("NV", NV, NV_SOURCES),
  NY: /* @__PURE__ */ items("NY", NY, NY_SOURCES),
  OR: /* @__PURE__ */ items("OR", OR, OR_SOURCES),
  SC: /* @__PURE__ */ items("SC", SC, SC_SOURCES),
  TN: /* @__PURE__ */ items("TN", TN, TN_SOURCES),
  UT: /* @__PURE__ */ items("UT", UT, UT_SOURCES),
  VA: /* @__PURE__ */ items("VA", VA, VA_SOURCES),
  VT: /* @__PURE__ */ items("VT", VT, VT_SOURCES),
  WA: /* @__PURE__ */ items("WA", WA, WA_SOURCES),
};
