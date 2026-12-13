// City and county seeds for RI; edit data/{cities,counties}/RI.json, not this file.
import cities from "../../data/cities/RI.json";
import counties from "../../data/counties/RI.json";
import sources from "../../data/sources/RI.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("RI", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("RI", counties, sources),
};

export default data;
