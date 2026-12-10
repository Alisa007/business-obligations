// City and county seeds for GA; edit data/{cities,counties}/GA.json, not this file.
import cities from "../../data/cities/GA.json";
import counties from "../../data/counties/GA.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("GA", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("GA", counties),
};

export default data;
