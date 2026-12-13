// City and county seeds for OK; edit data/{cities,counties}/OK.json, not this file.
import cities from "../../data/cities/OK.json";
import counties from "../../data/counties/OK.json";
import sources from "../../data/sources/OK.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("OK", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("OK", counties, sources),
};

export default data;
