// City and county seeds for MT; edit data/{cities,counties}/MT.json, not this file.
import cities from "../../data/cities/MT.json";
import counties from "../../data/counties/MT.json";
import sources from "../../data/sources/MT.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MT", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MT", counties, sources),
};

export default data;
