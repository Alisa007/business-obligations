// City and county seeds for NM; edit data/{cities,counties}/NM.json, not this file.
import cities from "../../data/cities/NM.json";
import counties from "../../data/counties/NM.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("NM", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("NM", counties),
};

export default data;
