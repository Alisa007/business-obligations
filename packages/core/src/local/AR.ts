// City and county seeds for AR; edit data/{cities,counties}/AR.json, not this file.
import cities from "../../data/cities/AR.json";
import counties from "../../data/counties/AR.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("AR", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("AR", counties),
};

export default data;
