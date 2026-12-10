// City and county seeds for MO; edit data/{cities,counties}/MO.json, not this file.
import cities from "../../data/cities/MO.json";
import counties from "../../data/counties/MO.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MO", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MO", counties),
};

export default data;
