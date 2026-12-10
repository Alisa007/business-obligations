// City and county seeds for WI; edit data/{cities,counties}/WI.json, not this file.
import cities from "../../data/cities/WI.json";
import counties from "../../data/counties/WI.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("WI", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("WI", counties),
};

export default data;
