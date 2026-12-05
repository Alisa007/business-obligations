// City and county seeds for VA; edit data/{cities,counties}/VA.json, not this file.
import cities from "../../data/cities/VA.json";
import counties from "../../data/counties/VA.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("VA", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("VA", counties),
};

export default data;
