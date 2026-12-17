import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-12";
const rows = [
  [
    "Rancho Cordova",
    "Sacramento",
    "city",
    "Register covered Rancho Cordova rental housing annually",
    "registration",
    "periodic health and safety inspections",
  ],
  [
    "Citrus Heights",
    "Sacramento",
    "city",
    "Register each covered Citrus Heights rental property annually",
    "registration",
    "within 30 days after a change",
  ],
  [
    "",
    "Sacramento",
    "county",
    "Register covered rentals in unincorporated Sacramento County",
    "registration",
    "at the start of each new tenancy",
  ],
  [
    "",
    "Los Angeles",
    "county",
    "Renew the rent registration for covered properties in unincorporated Los Angeles County",
    "registration",
    "by September 30 to avoid late fees",
  ],
  [
    "",
    "Los Angeles",
    "county",
    "Check habitability inspections for covered rentals in unincorporated Los Angeles County",
    "recordkeeping",
    "once every four years",
  ],
  [
    "Pasadena",
    "Los Angeles",
    "city",
    "Check Pasadena’s four-year rental inspection and occupancy certificate",
    "permit",
    "three or more units",
  ],
  [
    "San Jose",
    "Santa Clara",
    "city",
    "Update San José’s covered apartment rent registry annually",
    "registration",
    "recommends updating",
  ],
  [
    "South Lake Tahoe",
    "El Dorado",
    "city",
    "Check South Lake Tahoe’s multifamily rental inspection and renewal fee",
    "payment",
    "with the business license renewal",
  ],
  [
    "San Bernardino",
    "San Bernardino",
    "city",
    "Prepare for San Bernardino’s covered single-family rental inspection",
    "recordkeeping",
    "single-family homes, duplexes and triplexes",
  ],
  [
    "Hayward",
    "Alameda",
    "city",
    "Check Hayward’s rental inspection or approved self-certification",
    "recordkeeping",
    "annual rental program fee still applies",
  ],
] as const;

const item = (p: BusinessProfile, title: string) =>
  evaluate(p, { asOf }).items.find((i) => i.title === title);

describe("California municipal and unincorporated rental programs (batch 145)", () => {
  it.each(rows)(
    "checks the rental program for %s / %s",
    (city, county, jurisdiction, title, category, detail) => {
      const p: BusinessProfile = {
        city: city || (county === "Los Angeles" ? "Los Angeles" : "Sacramento"),
        county,
        state: "CA",
        entityType: "llc",
        naics: "531110",
        inUnincorporatedArea: jurisdiction === "county",
      };
      const obligation = item(p, title);
      if (!obligation) {
        throw new Error(`Missing rental program: ${title}`);
      }
      expect(obligation).toMatchObject({
        jurisdiction,
        category,
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(obligation.description).toContain(detail);
      expect(obligation.due).toBeUndefined();
      expect(obligation.url[0]).toMatch(/^https:\/\//);
      expect(localizeText(title, es)).not.toBe(title);
      expect(localizeText(obligation.description, es)).not.toBe(obligation.description);
      expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
      expect(item({ ...p, inUnincorporatedArea: !p.inUnincorporatedArea }, title)).toBeUndefined();
      expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
      expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
      expect(
        item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
      ).toBeDefined();
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
      ).toBe(false);
      if (jurisdiction === "county") {
        const municipality = county === "Los Angeles" ? "Los Angeles" : "Sacramento";
        expect(item({ ...p, city: municipality, inUnincorporatedArea: undefined }, title)).toBeUndefined();
      }
    },
  );
});
