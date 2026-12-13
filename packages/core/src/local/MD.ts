// City and county seeds for MD; edit data/{cities,counties}/MD.json, not this file.
import cities from "../../data/cities/MD.json";
import counties from "../../data/counties/MD.json";
import sources from "../../data/sources/MD.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MD", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MD", counties, sources),
};

export default data;
