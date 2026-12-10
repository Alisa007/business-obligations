// City and county seeds for NE; edit data/{cities,counties}/NE.json, not this file.
import cities from "../../data/cities/NE.json";
import counties from "../../data/counties/NE.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NE", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NE", counties),
};

export default data;
