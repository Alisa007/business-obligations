// City and county seeds for NC; edit data/{cities,counties}/NC.json, not this file.
import cities from "../../data/cities/NC.json";
import counties from "../../data/counties/NC.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NC", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NC", counties),
};

export default data;
