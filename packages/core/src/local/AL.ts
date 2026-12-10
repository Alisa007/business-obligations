// City and county seeds for AL; edit data/{cities,counties}/AL.json, not this file.
import cities from "../../data/cities/AL.json";
import counties from "../../data/counties/AL.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AL", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AL", counties),
};

export default data;
