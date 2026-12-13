// City and county seeds for NV; edit data/{cities,counties}/NV.json, not this file.
import cities from "../../data/cities/NV.json";
import counties from "../../data/counties/NV.json";
import sources from "../../data/sources/NV.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NV", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NV", counties, sources),
};

export default data;
