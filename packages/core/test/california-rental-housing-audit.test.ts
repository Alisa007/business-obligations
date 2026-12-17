import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-rental-housing-audit-142.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "531110",
    inUnincorporatedArea: false,
  });
  const cities = [
    [
      "Fresno",
      "Fresno",
      "Register covered Fresno residential rental properties",
      "registration",
      "does not remove the registration step",
    ],
    [
      "Sacramento",
      "Sacramento",
      "Register covered Sacramento properties for rental housing inspections",
      "registration",
      "even if the city has not contacted you",
    ],
    [
      "Richmond",
      "Contra Costa",
      "Check Richmond’s recurring residential rental inspection and fees",
      "payment",
      "three-year inspection cycle",
    ],
    [
      "Alameda",
      "Alameda",
      "Register covered Alameda rental units and update tenancies",
      "registration",
      "within 30 days of its start",
    ],
    [
      "Santa Cruz",
      "Santa Cruz",
      "Register covered Santa Cruz residential rentals for inspection",
      "registration",
      "within 60 days of acquiring it or converting it",
    ],
    [
      "Berkeley",
      "Alameda",
      "Check Berkeley’s annual rental housing safety inspection",
      "recordkeeping",
      "by July 1 each year",
    ],
    [
      "Antioch",
      "Contra Costa",
      "Submit Antioch’s rental dwelling inspection registration packet",
      "registration",
      "requires submission within 30 days",
    ],
    [
      "San Jose",
      "Santa Clara",
      "Check San José’s annual Residential Occupancy Permit",
      "permit",
      "building with three or more units",
    ],
    [
      "Modesto",
      "Stanislaus",
      "Register covered Modesto residential rental units",
      "registration",
      "Registration is free",
    ],
    [
      "Los Angeles",
      "Los Angeles",
      "Check Los Angeles multifamily rental inspections and fees",
      "payment",
      "at least two residential units and at least one is rented",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  describe("California municipal long-term rental housing programs (batch 142)", () => {
    it.each(cities)(
      "shows the %s requirement only in the appropriate profile",
      (city, county, title, category, detail) => {
        const p = profile(city, county);
        const obligation = item(p, title);
        if (!obligation) {
          throw new Error(`Missing rental housing requirement for ${city}`);
        }
        expect(obligation).toMatchObject({
          category,
          jurisdiction: "city",
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(obligation.description).toContain(detail);
        expect(obligation.due).toBeUndefined();
        expect(obligation.url[0]).toMatch(/^https:\/\//);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(obligation.description, es)).not.toBe(obligation.description);
        expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: undefined }, title)).toBeDefined();
        expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
        expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
        expect(
          item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
        ).toBeDefined();
        expect(
          buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
        ).toBe(false);
      },
    );

    it("retains registration, tenancy-change, local inspection and occupancy distinctions", () => {
      expect(item(profile("Fresno", "Fresno"), cities[0][2])?.description).toContain("inspection exemption");
      expect(item(profile("Alameda", "Alameda"), cities[3][2])?.description).toContain(
        "rent-controlled unit",
      );
      expect(item(profile("Berkeley", "Alameda"), cities[5][2])?.description).toContain(
        "separate from Rent Board registration",
      );
      expect(item(profile("San Jose", "Santa Clara"), cities[7][2])?.description).toContain(
        "original construction certificate",
      );
      expect(item(profile("Los Angeles", "Los Angeles"), cities[9][2])?.description).toContain(
        "separate from county programs",
      );
    });
  });
}

// california-rental-housing-audit-143.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "531110",
    inUnincorporatedArea: false,
  });
  const cities = [
    [
      "Concord",
      "Contra Costa",
      "Register covered Concord residential rentals each year",
      "registration",
      "covered-unit chart",
    ],
    [
      "Cudahy",
      "Los Angeles",
      "Register covered Cudahy residential rental units annually",
      "registration",
      "longer than 30 consecutive days",
    ],
    [
      "Inglewood",
      "Los Angeles",
      "File Inglewood’s annual residential property registration",
      "registration",
      "even if a covered property is not presently rented",
    ],
    [
      "Culver City",
      "Los Angeles",
      "Register covered Culver City rental units by July 31",
      "registration",
      "by July 31 each year",
    ],
    [
      "Santa Monica",
      "Los Angeles",
      "Register new covered Santa Monica tenancies",
      "registration",
      "within 30 days of the new tenancy’s start",
    ],
    [
      "El Cerrito",
      "Contra Costa",
      "Register covered El Cerrito rentals for inspection",
      "registration",
      "separate from the Rent Registry and city business license",
    ],
    [
      "Oxnard",
      "Ventura",
      "Register covered Oxnard residential rentals annually",
      "registration",
      "an exemption from only one",
    ],
    [
      "Palo Alto",
      "Santa Clara",
      "Check Palo Alto’s Rental Registry for properties with three or more units",
      "registration",
      "January 19, 2027",
    ],
    [
      "East Palo Alto",
      "San Mateo",
      "Register covered East Palo Alto units and report tenancy changes",
      "registration",
      "within 30 days after the tenancy starts",
    ],
    [
      "West Hollywood",
      "Los Angeles",
      "Register covered West Hollywood rental units and new tenancies",
      "registration",
      "within 30 days of move-in",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  describe("California municipal long-term rental housing programs (batch 143)", () => {
    it.each(cities)(
      "shows the %s requirement only in the appropriate profile",
      (city, county, title, category, detail) => {
        const p = profile(city, county);
        const obligation = item(p, title);
        if (!obligation) {
          throw new Error(`Missing rental housing requirement for ${city}`);
        }
        expect(obligation).toMatchObject({
          category,
          jurisdiction: "city",
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(obligation.description).toContain(detail);
        expect(obligation.due).toBeUndefined();
        expect(obligation.url[0]).toMatch(/^https:\/\//);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(obligation.description, es)).not.toBe(obligation.description);
        expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: undefined }, title)).toBeDefined();
        expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
        expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
        expect(
          item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
        ).toBeDefined();
        expect(
          buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
        ).toBe(false);
      },
    );

    it("keeps Palo Alto’s cycle and local registration triggers distinct", () => {
      expect(item(profile("Palo Alto", "Santa Clara"), cities[7][2])?.description).toContain(
        "program year 2026–27",
      );
      expect(item(profile("East Palo Alto", "San Mateo"), cities[8][2])?.description).toContain("January 1");
      expect(item(profile("El Cerrito", "Contra Costa"), cities[5][2])?.description).toContain(
        "every two years",
      );
      expect(item(profile("Inglewood", "Los Angeles"), cities[2][2])?.description).toContain(
        "two or more residential units",
      );
      expect(item(profile("West Hollywood", "Los Angeles"), cities[9][2])?.description).toContain(
        "outside rent limits",
      );
    });
  });
}

// california-rental-housing-audit-144.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "531110",
    inUnincorporatedArea: false,
  });
  const cities = [
    [
      "Davis",
      "Yolo",
      "Register covered Davis residential rental units",
      "registration",
      "within 60 days of construction, acquisition or conversion",
    ],
    [
      "Stockton",
      "San Joaquin",
      "Check Stockton’s residential rental inspection or self-certification",
      "recordkeeping",
      "at least once every four years",
    ],
    [
      "Beverly Hills",
      "Los Angeles",
      "Register covered Beverly Hills rental units and update tenancy changes",
      "registration",
      "within 30 days of signing",
    ],
    [
      "Bell Gardens",
      "Los Angeles",
      "Register covered Bell Gardens rentals by September 30",
      "registration",
      "by September 30 each year",
    ],
    [
      "San Leandro",
      "Alameda",
      "Register covered San Leandro rentals by January 31",
      "registration",
      "January 31, 2027",
    ],
    [
      "Mountain View",
      "Santa Clara",
      "Register covered Mountain View rentals and check the annual housing fee",
      "registration",
      "rather than treating the fee date as every registry deadline",
    ],
    [
      "Richmond",
      "Contra Costa",
      "Enroll Richmond rental property and register controlled tenancies",
      "registration",
      "each tenancy in a rent-controlled unit",
    ],
    [
      "Huntington Park",
      "Los Angeles",
      "Register and update covered Huntington Park rental units",
      "registration",
      "renew by December 30",
    ],
    [
      "Long Beach",
      "Los Angeles",
      "Register qualifying Long Beach rental properties for inspection",
      "registration",
      "excluding permitted ADUs and JADUs from the count",
    ],
    [
      "Los Angeles",
      "Los Angeles",
      "Submit the annual Los Angeles Rent Registry for covered units",
      "filing",
      "by the last day of February",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  describe("California municipal long-term rental housing programs (batch 144)", () => {
    it.each(cities)(
      "shows the %s requirement only in the appropriate profile",
      (city, county, title, category, detail) => {
        const p = profile(city, county);
        const obligation = item(p, title);
        if (!obligation) {
          throw new Error(`Missing rental housing requirement for ${city}`);
        }
        expect(obligation).toMatchObject({
          category,
          jurisdiction: "city",
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(obligation.description).toContain(detail);
        expect(obligation.due).toBeUndefined();
        expect(obligation.url[0]).toMatch(/^https:\/\//);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(obligation.description, es)).not.toBe(obligation.description);
        expect(item({ ...p, city: "Redding", county: "Shasta" }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(item({ ...p, inUnincorporatedArea: undefined }, title)).toBeDefined();
        expect(item({ ...p, naics: "721110", activities: ["short-term-rental"] }, title)).toBeUndefined();
        expect(item({ ...p, naics: "541611", activities: [] }, title)).toBeUndefined();
        expect(
          item({ ...p, naics: undefined, activities: ["long-term-residential-rental"] }, title),
        ).toBeDefined();
        expect(
          buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some((e) => e.title === title),
        ).toBe(false);
      },
    );

    it("keeps tenancy, filing and local unit-count triggers distinct", () => {
      expect(item(profile("Davis", "Yolo"), cities[0][2])?.description).toContain("before renting it");
      expect(item(profile("Stockton", "San Joaquin"), cities[1][2])?.description).toContain(
        "change in owner or management",
      );
      expect(item(profile("Long Beach", "Los Angeles"), cities[8][2])?.description).toContain(
        "within 60 days of acquiring",
      );
      expect(item(profile("Richmond", "Contra Costa"), cities[6][2])?.description).toContain(
        "separate from the city’s recurring rental inspection",
      );
      expect(item(profile("Los Angeles", "Los Angeles"), cities[9][2])?.description).toContain(
        "separate from the housing inspection process",
      );
    });
  });
}

// california-rental-housing-audit-145.test.ts
{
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
}

// california-rental-housing-audit-146.test.ts
{
  const asOf = "2026-12-12";
  const rows = [
    [
      "",
      "Marin",
      "county",
      "Complete Marin County’s rental registry for covered unincorporated properties",
      "registration",
      "January 1, 2027",
    ],
    [
      "",
      "Marin",
      "county",
      "Check the annual Marin County health permit for covered multi-unit rentals",
      "permit",
      "with the health permit license application",
    ],
    [
      "San Pablo",
      "Contra Costa",
      "city",
      "Register covered San Pablo rental units and renew annually",
      "registration",
      "within 30 days of renting",
    ],
    [
      "San Pablo",
      "Contra Costa",
      "city",
      "Check San Pablo’s rental certificate of compliance",
      "permit",
      "less than 30 days left",
    ],
    [
      "Pinole",
      "Contra Costa",
      "city",
      "Update Pinole rental enrollment and keep the inspection certificate current",
      "recordkeeping",
      "once every three years even though program fees are billed annually",
    ],
    [
      "El Cerrito",
      "Contra Costa",
      "city",
      "Submit El Cerrito’s annual rent report with business license renewal",
      "filing",
      "does not replace rental inspection registration",
    ],
    [
      "Lancaster",
      "Los Angeles",
      "city",
      "Check Lancaster’s rental housing business license and inspection pathway",
      "license",
      "that the owner does not occupy",
    ],
    [
      "Santa Ana",
      "Orange",
      "city",
      "Register covered Santa Ana rental units or file the applicable exemption",
      "registration",
      "on or before July 1",
    ],
    [
      "Anaheim",
      "Orange",
      "city",
      "Complete Anaheim’s quality rental housing certification when notified",
      "recordkeeping",
      "60 days from the date on the letter",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  describe("California rental-housing rules (batch 146)", () => {
    it.each(rows)(
      "scopes the rental program for %s / %s",
      (city, county, jurisdiction, title, category, detail) => {
        const p: BusinessProfile = {
          city: city || "Marin City",
          county,
          state: "CA",
          entityType: "llc",
          naics: "531110",
          inUnincorporatedArea: jurisdiction === "county",
        };
        const found = item(p, title);
        if (!found) {
          throw new Error(`Missing applicable rule: ${title}`);
        }
        expect(found).toMatchObject({
          jurisdiction,
          category,
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(found.description).toContain(detail);
        expect(found.due).toBeUndefined();
        expect(found.url[0]).toMatch(/^https:\/\//);
        expect(localizeText(title, es)).not.toBe(title);
        expect(localizeText(found.description, es)).not.toBe(found.description);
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
          expect(item({ ...p, city: "San Rafael", inUnincorporatedArea: undefined }, title)).toBeUndefined();
          expect(item({ ...p, city: "Novato", inUnincorporatedArea: undefined }, title)).toBeUndefined();
        }
      },
    );
    it("distinguishes the Anaheim license threshold from the housing certification trigger", () => {
      const p: BusinessProfile = {
        city: "Anaheim",
        county: "Orange",
        state: "CA",
        entityType: "llc",
        naics: "531110",
      };
      const license = item(p, "Obtain and renew an Anaheim business tax certificate");
      if (!license) {
        throw new Error("Anaheim license guidance missing");
      }
      expect(license.description).toContain("five or more rental units");
      expect(license.description).toContain("counting units across Anaheim properties");
      expect(localizeText(license.description, es)).toContain("cinco o más viviendas");
      expect(
        item(p, "Complete Anaheim’s quality rental housing certification when notified")?.description,
      ).toContain("two or more");
    });
  });
}
