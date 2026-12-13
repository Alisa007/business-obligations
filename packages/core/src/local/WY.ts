// City and county seeds for WY; edit data/{cities,counties}/WY.json, not this file.
import cities from "../../data/cities/WY.json";
import counties from "../../data/counties/WY.json";
import sources from "../../data/sources/WY.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("WY", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("WY", counties, sources),
};

export default data;
