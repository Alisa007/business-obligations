// City and county seeds for PA; edit data/{cities,counties}/PA.json, not this file.
import cities from "../../data/cities/PA.json";
import counties from "../../data/counties/PA.json";
import sources from "../../data/sources/PA.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("PA", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("PA", counties, sources),
};

export default data;
