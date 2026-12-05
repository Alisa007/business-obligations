// City and county seeds for MN; edit data/{cities,counties}/MN.json, not this file.
import cities from "../../data/cities/MN.json";
import counties from "../../data/counties/MN.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MN", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MN", counties),
};

export default data;
