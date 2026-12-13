// City and county seeds for IN; edit data/{cities,counties}/IN.json, not this file.
import cities from "../../data/cities/IN.json";
import counties from "../../data/counties/IN.json";
import sources from "../../data/sources/IN.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("IN", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("IN", counties, sources),
};

export default data;
