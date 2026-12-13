// City and county seeds for IL; edit data/{cities,counties}/IL.json, not this file.
import cities from "../../data/cities/IL.json";
import counties from "../../data/counties/IL.json";
import sources from "../../data/sources/IL.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("IL", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("IL", counties, sources),
};

export default data;
