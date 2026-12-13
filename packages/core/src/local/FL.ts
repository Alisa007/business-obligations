// City and county seeds for FL; edit data/{cities,counties}/FL.json, not this file.
import cities from "../../data/cities/FL.json";
import counties from "../../data/counties/FL.json";
import sources from "../../data/sources/FL.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("FL", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("FL", counties, sources),
};

export default data;
