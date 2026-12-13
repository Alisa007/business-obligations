// City and county seeds for MI; edit data/{cities,counties}/MI.json, not this file.
import cities from "../../data/cities/MI.json";
import counties from "../../data/counties/MI.json";
import sources from "../../data/sources/MI.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MI", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MI", counties, sources),
};

export default data;
