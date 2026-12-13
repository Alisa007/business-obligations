// City and county seeds for OH; edit data/{cities,counties}/OH.json, not this file.
import cities from "../../data/cities/OH.json";
import counties from "../../data/counties/OH.json";
import sources from "../../data/sources/OH.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("OH", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("OH", counties, sources),
};

export default data;
