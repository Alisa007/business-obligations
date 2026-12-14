import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

interface Location {
  name: string;
  items?: { id?: string; title?: string; template?: string; sources?: string[] }[];
}
const load = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as unknown;
const cities = load("../data/cities/CA.json") as Location[];
const counties = load("../data/counties/CA.json") as Location[];
const sources = load("../data/sources/CA.json") as Record<string, string>;
const rows = [
  ["Half Moon Bay", "San Mateo", "home-occupation-pathway", "https://ecode360.com/47033410"],
  [
    "Danville",
    "Contra Costa",
    "home-occupation-pathway",
    "https://www.danville.ca.gov/DocumentCenter/View/4916/Home-Business-Requirements-PDF",
  ],
  ["Oroville", "Butte", "business-license", "https://www.orovilleca.gov/317/Applications-Permits"],
  [
    "Gridley",
    "Butte",
    "home-occupation-pathway",
    "https://codelibrary.amlegal.com/codes/gridley/latest/gridley_ca/0-0-0-18975",
  ],
  [
    "Ceres",
    "Stanislaus",
    "home-occupation-permit",
    "https://www.ceres.gov/DocumentCenter/View/219/Home-Occupation-Permit-?bidId=",
  ],
  [
    "Clearlake",
    "Lake",
    "business-license",
    "https://www.clearlake.ca.us/DocumentCenter/View/2984/Fee-Schedule-2026-2027#page=3",
  ],
  [
    "Lake Forest",
    "Orange",
    "local-licenses",
    "https://cms2.revize.com/revize/lakeforest/Documents/Departments/Community%20Development/Planning/Plans%20and%20Standard%20Guidelines/Other%20General%20Plan%20Documents/General%20Plan%20Annual%20Progress%20Report%202025.pdf#page=18",
  ],
  ["Paradise", "Butte", "business-license", "https://www.paradiseca.gov/1417/Business-License-Information"],
] as const;
describe("California source migration (batch 212)", () => {
  it.each(rows)("provides the specific current city source for %s", (city, county, id, url) => {
    const row = cities.find((x) => x.name === city);
    const rule = row?.items?.find((x) => x.id === id);
    expect(rule).toBeDefined();
    const profile: BusinessProfile = { state: "CA", county, city, homeBased: true, entityType: "llc" };
    const items = evaluate(profile, { asOf: "2026-12-14" }).items;
    const current = items.find((x) => x.title === rule?.title);
    expect(JSON.stringify(current)).toContain(url);
    if (city === "Paradise") {
      expect(current?.description).toContain("Delivery-only businesses based outside");
      expect(localizeText(current?.description ?? "", es)).toContain("solo hacen entregas");
    }
  });
  it("keeps the current Siskiyou license source and repairs the malformed Tuolumne permit URL", () => {
    const siskiyou = counties.find((x) => x.name === "Siskiyou");
    const license = siskiyou?.items?.find((x) => x.id === "business-license");
    expect(license?.sources).toEqual(["siskiyoucounty-b8b38"]);
    expect(sources["siskiyoucounty-b8b38"]).toBe("https://www.siskiyoucounty.gov/795/Business-Licenses");
    const tuolumne = counties.find((x) => x.name === "Tuolumne");
    const permit = tuolumne?.items?.find((x) => x.template === "county-ca-local-hazmat");
    expect(permit?.sources).toEqual(["tuolumnecounty-4f783"]);
    expect(sources["tuolumnecounty-4f783"]).toBe(
      "https://www.tuolumnecounty.ca.gov/1555/Hazardous-Materials",
    );
  });
});
