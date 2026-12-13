// City and county seeds for CO; edit data/{cities,counties}/CO.json, not this file.
import cities from "../../data/cities/CO.json";
import counties from "../../data/counties/CO.json";
import sources from "../../data/sources/CO.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("CO", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("CO", counties, sources),
};

export default data;
