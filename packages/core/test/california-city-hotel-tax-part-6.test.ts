import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Pacific Grove",
        "Monterey",
        "Confirm and file Pacific Grove’s lodging tax return",
        "all",
        "15th of the following month",
      ],
      [
        "Pacifica",
        "San Mateo",
        "Confirm and file Pacifica’s lodging tax return",
        "all",
        "Finance directs hotels to submit monthly",
      ],
      [
        "Novato",
        "Marin",
        "Confirm and file Novato’s lodging tax return",
        "all",
        "directs registered hosts to file quarterly",
      ],
      [
        "St. Helena",
        "Napa",
        "File St. Helena’s monthly lodging tax return",
        "all",
        "even if you had no rentals",
      ],
      [
        "Yountville",
        "Napa",
        "Check and file Yountville’s monthly hotel lodging tax",
        "hotel",
        "next working day",
      ],
      [
        "American Canyon",
        "Napa",
        "Check and file American Canyon’s hotel lodging tax return",
        "hotel",
        "last working day",
      ],
      [
        "Marina",
        "Monterey",
        "Check and file Marina’s lodging tax return",
        "all",
        "later delinquency threshold",
      ],
      [
        "Sand City",
        "Monterey",
        "Check and file Sand City’s hotel lodging tax return",
        "hotel",
        "Within 30 days of opening",
      ],
      [
        "Del Rey Oaks",
        "Monterey",
        "Confirm and file Del Rey Oaks’ lodging tax return",
        "all",
        "15th of the following month after each quarter",
      ],
      [
        "Larkspur",
        "Marin",
        "Check and file Larkspur’s hotel lodging tax return",
        "hotel",
        "due immediately when the business ceases",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Northern California municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-93.test.ts
  {
    const cases = [
      [
        "Placerville",
        "El Dorado",
        "Check and file Placerville’s hotel lodging tax return",
        "hotel",
        "unless the city assigns a shorter period",
      ],
      [
        "Grass Valley",
        "Nevada",
        "Confirm and file Grass Valley’s lodging tax return",
        "all",
        "after the calendar year closes",
      ],
      [
        "Angels Camp",
        "Calaveras",
        "Check and file Angels Camp’s lodging tax return",
        "all",
        "monthly estimate",
      ],
      ["Jackson", "Amador", "Check and file Jackson’s hotel lodging tax return", "hotel", "last working day"],
      ["Sonora", "Tuolumne", "Confirm and file Sonora’s lodging tax return", "all", "even if no tax is due"],
      ["Eureka", "Humboldt", "Check and file Eureka’s lodging tax return", "all", "not the county return"],
      ["Ukiah", "Mendocino", "Confirm and file Ukiah’s lodging tax return", "all", "first day of the month"],
      [
        "Lakeport",
        "Lake",
        "Check and file Lakeport’s lodging tax return",
        "all",
        "applicable tourism assessment",
      ],
      [
        "Hollister",
        "San Benito",
        "Check and file Hollister’s hotel lodging tax return",
        "hotel",
        "itemize any claimed exemptions",
      ],
      [
        "San Juan Bautista",
        "San Benito",
        "Confirm and file San Juan Bautista’s lodging tax return",
        "all",
        "remit to the city monthly",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Foothill and North Coast municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-94.test.ts
  {
    const cases = [
      ["Arcata", "Humboldt", "Check and file Arcata’s lodging tax return", "all", "last business day"],
      [
        "Fortuna",
        "Humboldt",
        "Check and file Fortuna’s hotel lodging tax return",
        "hotel",
        "unless the city assigns",
      ],
      [
        "Trinidad",
        "Humboldt",
        "Check and file Trinidad’s hotel lodging tax return",
        "hotel",
        "tourist occupancy tax",
      ],
      ["Blue Lake", "Humboldt", "Check and file Blue Lake’s hotel lodging tax return", "hotel", "City Clerk"],
      [
        "Rio Dell",
        "Humboldt",
        "Check and file Rio Dell’s hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Crescent City",
        "Del Norte",
        "Check and file Crescent City’s lodging tax return",
        "all",
        "no rent was taxable",
      ],
      [
        "Fort Bragg",
        "Mendocino",
        "Check and file Fort Bragg’s lodging tax return",
        "all",
        "monthly reporting",
      ],
      [
        "Ferndale",
        "Humboldt",
        "Check and file Ferndale’s hotel lodging tax return",
        "hotel",
        "10th of the month",
      ],
      ["Clearlake", "Lake", "Check and file Clearlake’s lodging tax return", "all", "qualifying postmark"],
      [
        "Cloverdale",
        "Sonoma",
        "Check and file Cloverdale’s hotel lodging tax return",
        "hotel",
        "applicable tourism assessment",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Northern California and Wine Country municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-95.test.ts
  {
    const cases = [
      [
        "Corte Madera",
        "Marin",
        "Check and file Corte Madera’s lodging tax return",
        "all",
        "monthly reports and payments",
      ],
      [
        "Pinole",
        "Contra Costa",
        "Check and file Pinole’s hotel lodging tax return",
        "hotel",
        "Use the city’s lodging tax return",
      ],
      ["Orinda", "Contra Costa", "Check and file Orinda’s lodging tax return", "all", "separate steps"],
      [
        "Foster City",
        "San Mateo",
        "Check and file Foster City’s hotel lodging tax return",
        "hotel",
        "full amount collected",
      ],
      [
        "Brentwood",
        "Contra Costa",
        "Check and file Brentwood’s hotel lodging tax return",
        "hotel",
        "reporting duties on rental agents",
      ],
      [
        "Alhambra",
        "Los Angeles",
        "Check and file Alhambra’s hotel lodging tax return",
        "all",
        "Finance Director",
      ],
      [
        "Lafayette",
        "Contra Costa",
        "Check and file Lafayette’s hotel lodging tax return",
        "hotel",
        "not an unincorporated county return",
      ],
      [
        "Tulare",
        "Tulare",
        "Check and file Tulare’s hotel lodging tax return",
        "hotel",
        "not the county tax form",
      ],
      [
        "California City",
        "Kern",
        "Check and file California City’s hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      ["Madera", "Madera", "Check and file Madera’s hotel lodging tax return", "hotel", "transient room tax"],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Bay Area and inland California municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-96.test.ts
  {
    const cases = [
      [
        "Los Banos",
        "Merced",
        "Check and file Los Banos’s hotel lodging tax return",
        "hotel",
        "full amount collected",
      ],
      ["Dixon", "Solano", "Check and file Dixon’s hotel lodging tax return", "hotel", "within 15 days"],
      [
        "Woodland",
        "Yolo",
        "Check and file Woodland’s hotel lodging tax return",
        "hotel",
        "immediately when business ceases",
      ],
      [
        "Gustine",
        "Merced",
        "Check and file Gustine’s hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Corning",
        "Tehama",
        "Check and file Corning’s hotel lodging tax return",
        "hotel",
        "not delinquency as the filing date",
      ],
      [
        "Suisun City",
        "Solano",
        "Check and file Suisun City’s hotel lodging tax return",
        "hotel",
        "after each calendar month",
      ],
      ["Williams", "Colusa", "Check and file Williams’s hotel lodging tax return", "hotel", "within 30 days"],
      [
        "Red Bluff",
        "Tehama",
        "Check and file Red Bluff’s hotel lodging tax return",
        "hotel",
        "not the county tax office",
      ],
      ["Willows", "Glenn", "Check and file Willows’s lodging tax return", "all", "even if no tax is due"],
      [
        "Carson",
        "Los Angeles",
        "Check and file Carson’s hotel lodging tax return",
        "hotel",
        "last day of the following month",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Central Valley and other California cities municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-97.test.ts
  {
    const cases = [
      [
        "Artesia",
        "Los Angeles",
        "Check and file Artesia’s hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Los Alamitos",
        "Orange",
        "Check and file Los Alamitos’s hotel lodging tax return",
        "hotel",
        "when you file",
      ],
      [
        "La Palma",
        "Orange",
        "Check and file La Palma’s lodging tax return",
        "all",
        "hosting-platform filings",
      ],
      ["Stanton", "Orange", "Check and file Stanton’s hotel lodging tax return", "hotel", "full lodging tax"],
      [
        "La Mirada",
        "Los Angeles",
        "Check and file La Mirada’s hotel lodging tax return",
        "hotel",
        "when filing",
      ],
      ["Cypress", "Orange", "Check and file Cypress’s hotel lodging tax return", "hotel", "Finance Director"],
      [
        "Seal Beach",
        "Orange",
        "Check and file Seal Beach’s lodging tax return",
        "all",
        "first day of the second month",
      ],
      [
        "Duarte",
        "Los Angeles",
        "Check and file Duarte’s hotel lodging tax return",
        "hotel",
        "Finance Department’s lodging tax form",
      ],
      [
        "Paramount",
        "Los Angeles",
        "Check and file Paramount’s hotel lodging tax return",
        "hotel",
        "City Clerk",
      ],
      [
        "Monrovia",
        "Los Angeles",
        "Check and file Monrovia’s lodging tax return",
        "all",
        "separate rules for hosting platforms",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Los Angeles and Orange County cities municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: {
              checkedOn: expect.toSatisfy(
                (on: string) => on >= (city === "Los Alamitos" ? "2026-12-15" : asOf),
              ),
            },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-98.test.ts
  {
    const cases = [
      [
        "Hawaiian Gardens",
        "Los Angeles",
        "Check and file Hawaiian Gardens’s hotel lodging tax return",
        "hotel",
        "immediately when business ceases",
      ],
      [
        "Lomita",
        "Los Angeles",
        "Check and file Lomita’s hotel lodging tax return",
        "hotel",
        "city tax administrator",
      ],
      [
        "Temple City",
        "Los Angeles",
        "Check and file Temple City’s hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Monterey Park",
        "Los Angeles",
        "Check and file Monterey Park’s lodging tax return",
        "all",
        "short-term rental packet",
      ],
      [
        "Montebello",
        "Los Angeles",
        "Check and file Montebello’s hotel lodging tax return",
        "hotel",
        "15th of the next month",
      ],
      [
        "San Gabriel",
        "Los Angeles",
        "Check and file San Gabriel’s hotel lodging tax return",
        "hotel",
        "Finance Director",
      ],
      [
        "Rosemead",
        "Los Angeles",
        "Check and file Rosemead’s hotel lodging tax return",
        "hotel",
        "if business ceases",
      ],
      [
        "Commerce",
        "Los Angeles",
        "Check and file Commerce’s hotel lodging tax return",
        "hotel",
        "hotel visitor tax",
      ],
      [
        "El Monte",
        "Los Angeles",
        "Check and file El Monte’s hotel lodging tax return",
        "hotel",
        "each monthly reporting period",
      ],
      [
        "South El Monte",
        "Los Angeles",
        "Check and file South El Monte’s hotel lodging tax return",
        "hotel",
        "not El Monte’s monthly filing",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Los Angeles County municipalities municipal lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope, detail) => {
          const hotel: BusinessProfile = {
            state: "CA",
            city,
            county,
            entityType: "llc",
            naics: "721110",
            inUnincorporatedArea: false,
          };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(hotel, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(hotel, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  }
}
