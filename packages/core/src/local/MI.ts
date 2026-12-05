// City and county seeds for MI; edit data/{cities,counties}/MI.json, not this file.
import cities from "../../data/cities/MI.json";
import counties from "../../data/counties/MI.json";
import { places } from "../data/normalize";
import type { CountyJurisdiction, LocalData, LocalJurisdiction } from "../data/types";

const data: LocalData = {
  cities: /* @__PURE__ */ places<LocalJurisdiction>("MI", cities),
  counties: /* @__PURE__ */ places<CountyJurisdiction>("MI", counties),
};

export default data;
