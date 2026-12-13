// City and county seeds for NM; edit data/{cities,counties}/NM.json, not this file.
import cities from "../../data/cities/NM.json";
import counties from "../../data/counties/NM.json";
import sources from "../../data/sources/NM.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NM", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NM", counties, sources),
};

export default data;
