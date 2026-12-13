// City and county seeds for KY; edit data/{cities,counties}/KY.json, not this file.
import cities from "../../data/cities/KY.json";
import counties from "../../data/counties/KY.json";
import sources from "../../data/sources/KY.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("KY", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("KY", counties, sources),
};

export default data;
