// City and county seeds for ND; edit data/{cities,counties}/ND.json, not this file.
import cities from "../../data/cities/ND.json";
import counties from "../../data/counties/ND.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("ND", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("ND", counties),
};

export default data;
