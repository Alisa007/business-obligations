// City and county seeds for MS; edit data/{cities,counties}/MS.json, not this file.
import cities from "../../data/cities/MS.json";
import counties from "../../data/counties/MS.json";
import sources from "../../data/sources/MS.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MS", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MS", counties, sources),
};

export default data;
