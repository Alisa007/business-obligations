// City and county seeds for AK; edit data/{cities,counties}/AK.json, not this file.
import cities from "../../data/cities/AK.json";
import counties from "../../data/counties/AK.json";
import sources from "../../data/sources/AK.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AK", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AK", counties, sources),
};

export default data;
