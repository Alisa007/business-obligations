// City and county seeds for CA; edit data/{cities,counties}/CA.json, not this file.
import cities from "../../data/cities/CA.json";
import counties from "../../data/counties/CA.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("CA", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("CA", counties),
};

export default data;
