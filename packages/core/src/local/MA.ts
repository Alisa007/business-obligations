// City and county seeds for MA; edit data/{cities,counties}/MA.json, not this file.
import cities from "../../data/cities/MA.json";
import counties from "../../data/counties/MA.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MA", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MA", counties),
};

export default data;
