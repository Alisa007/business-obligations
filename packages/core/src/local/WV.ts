// City and county seeds for WV; edit data/{cities,counties}/WV.json, not this file.
import cities from "../../data/cities/WV.json";
import counties from "../../data/counties/WV.json";
import sources from "../../data/sources/WV.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("WV", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("WV", counties, sources),
};

export default data;
