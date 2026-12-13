// City and county seeds for AZ; edit data/{cities,counties}/AZ.json, not this file.
import cities from "../../data/cities/AZ.json";
import counties from "../../data/counties/AZ.json";
import sources from "../../data/sources/AZ.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AZ", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AZ", counties, sources),
};

export default data;
