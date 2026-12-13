// City and county seeds for MO; edit data/{cities,counties}/MO.json, not this file.
import cities from "../../data/cities/MO.json";
import counties from "../../data/counties/MO.json";
import sources from "../../data/sources/MO.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MO", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MO", counties, sources),
};

export default data;
