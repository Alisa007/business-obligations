// City and county seeds for NY; edit data/{cities,counties}/NY.json, not this file.
import cities from "../../data/cities/NY.json";
import counties from "../../data/counties/NY.json";
import sources from "../../data/sources/NY.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NY", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NY", counties, sources),
};

export default data;
