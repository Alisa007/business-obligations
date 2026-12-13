// City and county seeds for DC; edit data/{cities,counties}/DC.json, not this file.
import cities from "../../data/cities/DC.json";
import counties from "../../data/counties/DC.json";
import sources from "../../data/sources/DC.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("DC", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("DC", counties, sources),
};

export default data;
