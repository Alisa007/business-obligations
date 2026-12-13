// City and county seeds for ID; edit data/{cities,counties}/ID.json, not this file.
import cities from "../../data/cities/ID.json";
import counties from "../../data/counties/ID.json";
import sources from "../../data/sources/ID.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("ID", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("ID", counties, sources),
};

export default data;
