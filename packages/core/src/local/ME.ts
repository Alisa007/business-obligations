// City and county seeds for ME; edit data/{cities,counties}/ME.json, not this file.
import cities from "../../data/cities/ME.json";
import counties from "../../data/counties/ME.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("ME", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("ME", counties),
};

export default data;
