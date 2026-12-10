// City and county seeds for WY; edit data/{cities,counties}/WY.json, not this file.
import cities from "../../data/cities/WY.json";
import counties from "../../data/counties/WY.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("WY", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("WY", counties),
};

export default data;
