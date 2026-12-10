// City and county seeds for IL; edit data/{cities,counties}/IL.json, not this file.
import cities from "../../data/cities/IL.json";
import counties from "../../data/counties/IL.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("IL", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("IL", counties),
};

export default data;
