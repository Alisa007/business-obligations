// City and county seeds for HI; edit data/{cities,counties}/HI.json, not this file.
import cities from "../../data/cities/HI.json";
import counties from "../../data/counties/HI.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("HI", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("HI", counties),
};

export default data;
