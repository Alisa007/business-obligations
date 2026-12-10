// City and county seeds for TX; edit data/{cities,counties}/TX.json, not this file.
import cities from "../../data/cities/TX.json";
import counties from "../../data/counties/TX.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("TX", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("TX", counties),
};

export default data;
