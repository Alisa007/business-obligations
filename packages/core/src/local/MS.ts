// City and county seeds for MS; edit data/{cities,counties}/MS.json, not this file.
import cities from "../../data/cities/MS.json";
import counties from "../../data/counties/MS.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MS", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MS", counties),
};

export default data;
