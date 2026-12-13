// City and county seeds for CA; edit data/{cities,counties}/CA.json, not this file.
import cities from "../../data/cities/CA.json";
import counties from "../../data/counties/CA.json";
import sources from "../../data/sources/CA.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("CA", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("CA", counties, sources),
};

export default data;
