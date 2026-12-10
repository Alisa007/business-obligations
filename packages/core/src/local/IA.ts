// City and county seeds for IA; edit data/{cities,counties}/IA.json, not this file.
import cities from "../../data/cities/IA.json";
import counties from "../../data/counties/IA.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("IA", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("IA", counties),
};

export default data;
