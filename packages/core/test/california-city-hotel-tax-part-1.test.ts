import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      ["Calimesa", "Riverside", "Use Calimesa’s city lodging tax form", "hotel", "stops operating"],
      [
        "Colton",
        "San Bernardino",
        "Check Colton’s hotel lodging tax return and rent reporting",
        "hotel",
        "even if you have not received it",
      ],
      [
        "Loma Linda",
        "San Bernardino",
        "File the hotel lodging tax return with Loma Linda’s city treasurer",
        "hotel",
        "city treasurer sets",
      ],
      [
        "Highland",
        "San Bernardino",
        "Check Highland’s hotel lodging tax return and closure filing",
        "hotel",
        "rather than waiting",
      ],
      [
        "Yucaipa",
        "San Bernardino",
        "Check Yucaipa’s lodging tax return when operating or closing",
        "hotel",
        "at least ten days",
      ],
      ["Hemet", "Riverside", "Use Hemet’s city lodging tax filing portal", "all", "balance-only payment"],
      [
        "Perris",
        "Riverside",
        "File Perris’s hotel lodging tax return even when no tax is due",
        "hotel",
        "no tax due",
      ],
      [
        "Lake Elsinore",
        "Riverside",
        "Confirm Lake Elsinore’s lodging tax reporting period before filing",
        "all",
        "instructions describe monthly",
      ],
      [
        "San Jacinto",
        "Riverside",
        "Check San Jacinto’s monthly hotel lodging tax return",
        "hotel",
        "each calendar month",
      ],
      [
        "Chino Hills",
        "San Bernardino",
        "Use the Chino Hills monthly hotel lodging tax return",
        "hotel",
        "rather than using a county or Chino form",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Inland Empire municipal lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-101.test.ts
  {
    const cases = [
      [
        "Beaumont",
        "Riverside",
        "Check Beaumont’s quarterly hotel lodging tax return",
        "hotel",
        "shorter reporting period",
      ],
      [
        "Fontana",
        "San Bernardino",
        "File Fontana’s city hotel lodging tax return and check closure timing",
        "hotel",
        "due immediately",
      ],
      [
        "Chino",
        "San Bernardino",
        "Check Chino’s quarterly hotel lodging tax return",
        "hotel",
        "not Chino Hills",
      ],
      [
        "Montclair",
        "San Bernardino",
        "File Montclair’s hotel lodging report with the city treasurer",
        "hotel",
        "city treasurer",
      ],
      [
        "Norco",
        "Riverside",
        "Check Norco’s city finance return for hotel lodging tax",
        "hotel",
        "Finance Director",
      ],
      [
        "Jurupa Valley",
        "Riverside",
        "Confirm Jurupa Valley’s hotel lodging tax receipt date",
        "hotel",
        "30th day",
      ],
      [
        "Eastvale",
        "Riverside",
        "Check Eastvale’s last working day for hotel lodging tax",
        "hotel",
        "last working day",
      ],
      [
        "Canyon Lake",
        "Riverside",
        "Check Canyon Lake’s hotel lodging tax reporting period",
        "hotel",
        "whether or not received",
      ],
      [
        "Menifee",
        "Riverside",
        "Check Menifee’s monthly hotel lodging tax return",
        "hotel",
        "credit card service charges",
      ],
      [
        "Claremont",
        "Los Angeles",
        "Check Claremont’s monthly lodging tax return and payment cutoff",
        "all",
        "payment without penalty",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Inland and eastern Los Angeles County lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-102.test.ts
  {
    const cases = [
      [
        "Victorville",
        "San Bernardino",
        "Check Victorville’s hotel lodging tax return and city filing period",
        "city clerk",
      ],
      [
        "Hesperia",
        "San Bernardino",
        "Use Hesperia’s city lodging tax return and keep exemption documentation",
        "at least three years",
      ],
      [
        "Apple Valley",
        "San Bernardino",
        "Check Apple Valley’s last working day for hotel lodging tax",
        "last working day",
      ],
      [
        "Barstow",
        "San Bernardino",
        "Check Barstow’s quarterly hotel lodging tax return and exemption records",
        "exemption certificate",
      ],
      [
        "Adelanto",
        "San Bernardino",
        "Check Adelanto’s last working day for the quarterly hotel return",
        "each calendar quarter",
      ],
      [
        "Rancho Palos Verdes",
        "Los Angeles",
        "Confirm the city filing period for Rancho Palos Verdes hotel lodging tax",
        "form calls for monthly",
      ],
      [
        "Signal Hill",
        "Los Angeles",
        "Confirm Signal Hill’s hotel lodging tax reporting period before filing",
        "month-end reporting periods",
      ],
      ["Tustin", "Orange", "File Tustin’s city return for quarterly hotel lodging tax", "Orange County form"],
      [
        "Lake Forest",
        "Orange",
        "Check Lake Forest’s receipt cutoff for monthly hotel lodging tax",
        "20th day",
      ],
      ["Laguna Hills", "Orange", "Check Laguna Hills’ city hotel lodging tax return", "not permission"],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("High Desert and Southern California hotel lodging tax filing coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, detail) => {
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
          expect(find(rental, title)).toBeUndefined();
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
  } // california-city-hotel-tax-audit-103.test.ts
  {
    const cases = [
      [
        "Westminster",
        "Orange",
        "Check Westminster’s hotel lodging tax reporting period",
        "hotel",
        "quarterly filing path",
      ],
      [
        "Fountain Valley",
        "Orange",
        "File the Fountain Valley city hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Brea",
        "Orange",
        "Confirm Brea’s lodging tax filing cutoff for your lodging type",
        "all",
        "longer period",
      ],
      [
        "Placentia",
        "Orange",
        "Check Placentia’s hotel and short-term rental lodging tax schedules",
        "all",
        "$50,000",
      ],
      [
        "Yorba Linda",
        "Orange",
        "Check Yorba Linda’s city finance return for hotel lodging tax",
        "hotel",
        "finance director",
      ],
      [
        "San Juan Capistrano",
        "Orange",
        "Check San Juan Capistrano’s city hotel lodging tax return",
        "hotel",
        "Orange County return",
      ],
      [
        "Aliso Viejo",
        "Orange",
        "Confirm Aliso Viejo’s quarterly hotel lodging tax cutoff",
        "hotel",
        "last day of that month",
      ],
      [
        "Laguna Niguel",
        "Orange",
        "Confirm Laguna Niguel’s quarterly hotel lodging tax cutoff",
        "hotel",
        "On closure",
      ],
      [
        "Laguna Woods",
        "Orange",
        "Check Laguna Woods’ city hotel lodging tax return and closure filing",
        "hotel",
        "operations stop",
      ],
      [
        "Rialto",
        "San Bernardino",
        "Use Rialto’s quarterly hotel lodging tax form",
        "hotel",
        "exemption fields",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Orange County and Rialto lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-104.test.ts
  {
    const cases = [
      [
        "Wildomar",
        "Riverside",
        "File Wildomar’s quarterly hotel lodging tax return",
        "hotel",
        "shorter period",
      ],
      [
        "Murrieta",
        "Riverside",
        "Check Murrieta’s last-working-day deadline for hotel lodging tax",
        "hotel",
        "last working day",
      ],
      [
        "Desert Hot Springs",
        "Riverside",
        "File Desert Hot Springs’ monthly city lodging tax return",
        "all",
        "no tax was collected",
      ],
      [
        "Coachella",
        "Riverside",
        "File Coachella’s quarterly short-term rental lodging tax return",
        "str",
        "even if no tax is due",
      ],
      [
        "Indian Wells",
        "Riverside",
        "Check Indian Wells’ lodging tax schedule for your residential rental permit",
        "str",
        "unrestricted permit",
      ],
      [
        "La Quinta",
        "Riverside",
        "File La Quinta’s monthly lodging tax return for vacation rentals",
        "str",
        "zero-reporting",
      ],
      [
        "Santa Ana",
        "Orange",
        "File Santa Ana’s monthly Hotel Visitors’ Tax return",
        "hotel",
        "calendar-month reporting",
      ],
      [
        "Selma",
        "Fresno",
        "Use Selma’s quarterly city hotel lodging tax return",
        "hotel",
        "becomes delinquent",
      ],
      [
        "Firebaugh",
        "Fresno",
        "Check Firebaugh’s quarterly hotel tax return and payment dates",
        "hotel",
        "payment due on the first day",
      ],
      [
        "Kerman",
        "Fresno",
        "Confirm the reporting month on Kerman’s city hotel lodging tax return",
        "hotel",
        "wording about which month",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Riverside, Orange, and Fresno county cities lodging tax filing coverage", () => {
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
          const operator = scope === "str" ? rental : hotel;
          const item = find(operator, title);
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope !== "hotel");
          expect(find({ ...operator, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(operator, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(operator, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-105.test.ts
  {
    const cases = [
      [
        "Merced",
        "Merced",
        "File the City of Merced’s quarterly hotel lodging tax return",
        "hotel",
        "not the Merced County form",
      ],
      [
        "Livingston",
        "Merced",
        "File Livingston’s city hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Reedley",
        "Fresno",
        "Check Reedley’s last-working-day cutoff for quarterly hotel tax",
        "hotel",
        "last working day",
      ],
      [
        "Yucca Valley",
        "San Bernardino",
        "Check Yucca Valley’s filing schedule for vacation rental lodging tax",
        "str",
        "annual filing election",
      ],
      [
        "Banning",
        "Riverside",
        "Confirm Banning’s quarterly hotel lodging tax filing cutoff",
        "hotel",
        "cutoff shown for your account",
      ],
      [
        "Huron",
        "Fresno",
        "Check Huron’s city hotel tax filing and delinquency dates",
        "hotel",
        "delinquent after the last day",
      ],
      [
        "Kingsburg",
        "Fresno",
        "File Kingsburg’s quarterly transient room tax return",
        "hotel",
        "transient room tax return",
      ],
      [
        "Coalinga",
        "Fresno",
        "Check Coalinga’s quarterly lodging tax return and payment dates",
        "hotel",
        "payment due on the first day",
      ],
      [
        "Mendota",
        "Fresno",
        "Check Mendota’s monthly hotel tax cutoff and quarterly approval",
        "hotel",
        "written consent",
      ],
      [
        "Fowler",
        "Fresno",
        "Use Fowler’s quarterly city lodging tax return",
        "all",
        "Short-term rentals are also covered",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Central Valley and inland California cities lodging tax filing coverage", () => {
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
          const operator = scope === "str" ? rental : hotel;
          const item = find(operator, title);
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope !== "hotel");
          expect(find({ ...operator, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(operator, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(operator, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events).toEqual([]);
          expect(item?.kind).toBe("prompt");
          expect(item?.due).toBeUndefined();
        },
      );
    });
  } // california-city-hotel-tax-audit-106.test.ts
  {
    const cases = [
      [
        "Lindsay",
        "Tulare",
        "File Lindsay’s quarterly city hotel lodging tax return",
        "hotel",
        "shorter period",
      ],
      [
        "Exeter",
        "Tulare",
        "Check Exeter’s quarterly city hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Porterville",
        "Tulare",
        "File Porterville’s quarterly hotel and motel lodging tax return",
        "hotel",
        "city tax administrator",
      ],
      [
        "Dinuba",
        "Tulare",
        "Confirm Dinuba’s city hotel lodging tax filing instructions",
        "hotel",
        "Ordinance 971",
      ],
      ["Wasco", "Kern", "Use Wasco’s quarterly hotel lodging tax report", "hotel", "sold or suspended"],
      [
        "Delano",
        "Kern",
        "Use Delano’s monthly hotel and motel tax return",
        "hotel",
        "downloadable hotel and motel return",
      ],
      ["Taft", "Kern", "File and remit Taft’s quarterly hotel lodging tax", "hotel", "stops operating"],
      [
        "Ridgecrest",
        "Kern",
        "Use Ridgecrest’s monthly lodging tax and tourism assessment return",
        "all",
        "separate tourism district assessment",
      ],
      [
        "Tehachapi",
        "Kern",
        "Check Tehachapi’s lodging tax return for your property type",
        "all",
        "two or more bedrooms",
      ],
      [
        "Atwater",
        "Merced",
        "Use Atwater’s city hotel and motel lodging tax return",
        "hotel",
        "qualifying permanent residents",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Tulare, Kern, and Merced county cities lodging tax filing coverage", () => {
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
          const operator = hotel;
          const item = find(operator, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope !== "hotel");
          expect(find({ ...operator, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(
            evaluate(operator, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(operator, { from: "2027-02-01", to: "2027-03-31" }).events.filter(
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
