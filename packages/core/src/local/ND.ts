// City and county seeds for ND; edit data/{cities,counties}/ND.json, not this file.
import cities from "../../data/cities/ND.json";
import counties from "../../data/counties/ND.json";
import sources from "../../data/sources/ND.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("ND", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("ND", counties, sources),
};

export default data;
