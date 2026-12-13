// City and county seeds for HI; edit data/{cities,counties}/HI.json, not this file.
import cities from "../../data/cities/HI.json";
import counties from "../../data/counties/HI.json";
import sources from "../../data/sources/HI.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("HI", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("HI", counties, sources),
};

export default data;
