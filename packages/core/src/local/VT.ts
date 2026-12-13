// City and county seeds for VT; edit data/{cities,counties}/VT.json, not this file.
import cities from "../../data/cities/VT.json";
import counties from "../../data/counties/VT.json";
import sources from "../../data/sources/VT.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("VT", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("VT", counties, sources),
};

export default data;
