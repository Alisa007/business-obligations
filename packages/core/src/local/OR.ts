// City and county seeds for OR; edit data/{cities,counties}/OR.json, not this file.
import cities from "../../data/cities/OR.json";
import counties from "../../data/counties/OR.json";
import sources from "../../data/sources/OR.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("OR", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("OR", counties, sources),
};

export default data;
