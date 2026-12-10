// City and county seeds for SD; edit data/{cities,counties}/SD.json, not this file.
import cities from "../../data/cities/SD.json";
import counties from "../../data/counties/SD.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("SD", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("SD", counties),
};

export default data;
