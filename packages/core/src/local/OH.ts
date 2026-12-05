// City and county seeds for OH; edit data/{cities,counties}/OH.json, not this file.
import cities from "../../data/cities/OH.json";
import counties from "../../data/counties/OH.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("OH", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("OH", counties),
};

export default data;
