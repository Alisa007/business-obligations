// City and county seeds for WA; edit data/{cities,counties}/WA.json, not this file.
import cities from "../../data/cities/WA.json";
import counties from "../../data/counties/WA.json";
import sources from "../../data/sources/WA.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("WA", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("WA", counties, sources),
};

export default data;
