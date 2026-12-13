// City and county seeds for NC; edit data/{cities,counties}/NC.json, not this file.
import cities from "../../data/cities/NC.json";
import counties from "../../data/counties/NC.json";
import sources from "../../data/sources/NC.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NC", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NC", counties, sources),
};

export default data;
