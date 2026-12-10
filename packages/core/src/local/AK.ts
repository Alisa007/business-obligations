// City and county seeds for AK; edit data/{cities,counties}/AK.json, not this file.
import cities from "../../data/cities/AK.json";
import counties from "../../data/counties/AK.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AK", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AK", counties),
};

export default data;
