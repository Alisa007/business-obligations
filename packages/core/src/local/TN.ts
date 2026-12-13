// City and county seeds for TN; edit data/{cities,counties}/TN.json, not this file.
import cities from "../../data/cities/TN.json";
import counties from "../../data/counties/TN.json";
import sources from "../../data/sources/TN.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("TN", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("TN", counties, sources),
};

export default data;
