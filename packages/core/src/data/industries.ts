// Per-state files of industry-scoped items; edit data/industries/*.json, then list the file here.
import CA from "../../data/industries/CA.json";
import DE from "../../data/industries/DE.json";
import FL from "../../data/industries/FL.json";
import IL from "../../data/industries/IL.json";
import MI from "../../data/industries/MI.json";
import NY from "../../data/industries/NY.json";
import ND from "../../data/industries/ND.json";
import TX from "../../data/industries/TX.json";
import CA_SOURCES from "../../data/sources/CA.json";
import DE_SOURCES from "../../data/sources/DE.json";
import FL_SOURCES from "../../data/sources/FL.json";
import IL_SOURCES from "../../data/sources/IL.json";
import MI_SOURCES from "../../data/sources/MI.json";
import NY_SOURCES from "../../data/sources/NY.json";
import ND_SOURCES from "../../data/sources/ND.json";
import TX_SOURCES from "../../data/sources/TX.json";
import { items } from "./stored";
import type { LocalItem } from "./types";

/** Licenses, permits and registrations a state requires of particular industries, by state code. */
export const INDUSTRY_ITEMS: Record<string, LocalItem[]> = {
  CA: /* @__PURE__ */ items("CA", CA, CA_SOURCES),
  DE: /* @__PURE__ */ items("DE", DE, DE_SOURCES),
  FL: /* @__PURE__ */ items("FL", FL, FL_SOURCES),
  IL: /* @__PURE__ */ items("IL", IL, IL_SOURCES),
  MI: /* @__PURE__ */ items("MI", MI, MI_SOURCES),
  NY: /* @__PURE__ */ items("NY", NY, NY_SOURCES),
  ND: /* @__PURE__ */ items("ND", ND, ND_SOURCES),
  TX: /* @__PURE__ */ items("TX", TX, TX_SOURCES),
};
