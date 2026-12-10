// City and county seeds for NJ; edit data/{cities,counties}/NJ.json, not this file.
import cities from "../../data/cities/NJ.json";
import counties from "../../data/counties/NJ.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NJ", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NJ", counties),
};

export default data;
