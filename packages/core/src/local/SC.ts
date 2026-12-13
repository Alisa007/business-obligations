// City and county seeds for SC; edit data/{cities,counties}/SC.json, not this file.
import cities from "../../data/cities/SC.json";
import counties from "../../data/counties/SC.json";
import sources from "../../data/sources/SC.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("SC", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("SC", counties, sources),
};

export default data;
