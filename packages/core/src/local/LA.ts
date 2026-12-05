// City and county seeds for LA; edit data/{cities,counties}/LA.json, not this file.
import cities from "../../data/cities/LA.json";
import counties from "../../data/counties/LA.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("LA", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("LA", counties),
};

export default data;
