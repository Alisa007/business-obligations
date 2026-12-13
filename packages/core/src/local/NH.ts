// City and county seeds for NH; edit data/{cities,counties}/NH.json, not this file.
import cities from "../../data/cities/NH.json";
import counties from "../../data/counties/NH.json";
import sources from "../../data/sources/NH.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NH", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NH", counties, sources),
};

export default data;
