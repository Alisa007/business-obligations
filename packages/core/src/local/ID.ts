// City and county seeds for ID; edit data/{cities,counties}/ID.json, not this file.
import cities from "../../data/cities/ID.json";
import counties from "../../data/counties/ID.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("ID", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("ID", counties),
};

export default data;
