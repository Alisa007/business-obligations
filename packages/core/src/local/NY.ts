// City and county seeds for NY; edit data/{cities,counties}/NY.json, not this file.
import cities from "../../data/cities/NY.json";
import counties from "../../data/counties/NY.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NY", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NY", counties),
};

export default data;
