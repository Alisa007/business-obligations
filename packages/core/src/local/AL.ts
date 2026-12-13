// City and county seeds for AL; edit data/{cities,counties}/AL.json, not this file.
import cities from "../../data/cities/AL.json";
import counties from "../../data/counties/AL.json";
import sources from "../../data/sources/AL.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AL", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AL", counties, sources),
};

export default data;
