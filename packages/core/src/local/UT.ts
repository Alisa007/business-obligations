// City and county seeds for UT; edit data/{cities,counties}/UT.json, not this file.
import cities from "../../data/cities/UT.json";
import counties from "../../data/counties/UT.json";
import sources from "../../data/sources/UT.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("UT", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("UT", counties, sources),
};

export default data;
