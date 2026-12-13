// City and county seeds for IA; edit data/{cities,counties}/IA.json, not this file.
import cities from "../../data/cities/IA.json";
import counties from "../../data/counties/IA.json";
import sources from "../../data/sources/IA.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("IA", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("IA", counties, sources),
};

export default data;
