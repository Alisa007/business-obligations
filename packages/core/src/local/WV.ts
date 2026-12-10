// City and county seeds for WV; edit data/{cities,counties}/WV.json, not this file.
import cities from "../../data/cities/WV.json";
import counties from "../../data/counties/WV.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("WV", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("WV", counties),
};

export default data;
