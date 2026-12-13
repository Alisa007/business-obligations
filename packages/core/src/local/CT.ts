// City and county seeds for CT; edit data/{cities,counties}/CT.json, not this file.
import cities from "../../data/cities/CT.json";
import counties from "../../data/counties/CT.json";
import sources from "../../data/sources/CT.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("CT", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("CT", counties, sources),
};

export default data;
