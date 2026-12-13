// City and county seeds for MN; edit data/{cities,counties}/MN.json, not this file.
import cities from "../../data/cities/MN.json";
import counties from "../../data/counties/MN.json";
import sources from "../../data/sources/MN.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MN", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MN", counties, sources),
};

export default data;
