// City and county seeds for RI; edit data/{cities,counties}/RI.json, not this file.
import cities from "../../data/cities/RI.json";
import counties from "../../data/counties/RI.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("RI", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("RI", counties),
};

export default data;
