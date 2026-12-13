// City and county seeds for KS; edit data/{cities,counties}/KS.json, not this file.
import cities from "../../data/cities/KS.json";
import counties from "../../data/counties/KS.json";
import sources from "../../data/sources/KS.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("KS", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("KS", counties, sources),
};

export default data;
