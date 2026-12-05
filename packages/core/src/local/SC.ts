// City and county seeds for SC; edit data/{cities,counties}/SC.json, not this file.
import cities from "../../data/cities/SC.json";
import counties from "../../data/counties/SC.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("SC", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("SC", counties),
};

export default data;
