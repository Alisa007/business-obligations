// City and county seeds for KS; edit data/{cities,counties}/KS.json, not this file.
import cities from "../../data/cities/KS.json";
import counties from "../../data/counties/KS.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("KS", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("KS", counties),
};

export default data;
