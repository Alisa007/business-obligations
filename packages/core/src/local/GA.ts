// City and county seeds for GA; edit data/{cities,counties}/GA.json, not this file.
import cities from "../../data/cities/GA.json";
import counties from "../../data/counties/GA.json";
import sources from "../../data/sources/GA.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("GA", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("GA", counties, sources),
};

export default data;
