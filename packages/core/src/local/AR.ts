// City and county seeds for AR; edit data/{cities,counties}/AR.json, not this file.
import cities from "../../data/cities/AR.json";
import counties from "../../data/counties/AR.json";
import sources from "../../data/sources/AR.json";
import { places } from "../data/stored";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AR", cities, sources),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AR", counties, sources),
};

export default data;
