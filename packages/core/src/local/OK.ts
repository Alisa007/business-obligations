// City and county seeds for OK; edit data/{cities,counties}/OK.json, not this file.
import cities from "../../data/cities/OK.json";
import counties from "../../data/counties/OK.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("OK", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("OK", counties),
};

export default data;
