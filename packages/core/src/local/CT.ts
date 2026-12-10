// City and county seeds for CT; edit data/{cities,counties}/CT.json, not this file.
import cities from "../../data/cities/CT.json";
import counties from "../../data/counties/CT.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("CT", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("CT", counties),
};

export default data;
