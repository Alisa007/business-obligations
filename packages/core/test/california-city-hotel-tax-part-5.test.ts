import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Elk Grove",
        "Sacramento",
        "Confirm Elk Grove’s lodging tax reporting period",
        "period assigned",
        "all",
        null,
      ],
      [
        "Folsom",
        "Sacramento",
        "Check Folsom’s quarterly lodging tax and final return",
        "within 60 days",
        "all",
        null,
      ],
      [
        "Huntington Beach",
        "Orange",
        "Check Huntington Beach’s last business day for hotel lodging tax",
        "must receive both",
        "hotel",
        null,
      ],
      [
        "Dana Point",
        "Orange",
        "Check Dana Point’s hotel or short-term rental lodging tax deadline",
        "after each calendar quarter",
        "all",
        null,
      ],
      [
        "West Hollywood",
        "Los Angeles",
        "File West Hollywood’s monthly hotel lodging tax and tourism district return",
        "tourism improvement district assessment",
        "hotel",
        "-1",
      ],
      [
        "Mill Valley",
        "Marin",
        "Check Mill Valley’s monthly lodging tax cutoff",
        "within 25 days",
        "all",
        null,
      ],
      [
        "San Dimas",
        "Los Angeles",
        "Check San Dimas’ quarterly hotel lodging tax and closure filing",
        "city clerk sets",
        "hotel",
        null,
      ],
      [
        "Rancho Mirage",
        "Riverside",
        "Check Rancho Mirage’s hotel lodging tax reporting period",
        "thirteen 28-day periods",
        "hotel",
        null,
      ],
      ["Indio", "Riverside", "File Indio’s monthly lodging tax return", "even with no revenue", "all", "-1"],
      [
        "Pasadena",
        "Los Angeles",
        "File Pasadena’s hotel lodging tax and district return by the 20th",
        "same form",
        "hotel",
        "20",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Additional California city lodging reporting and scope", () => {
      it.each(cases)(
        "routes %s to the verified municipal filing",
        (city, county, title, detail, scope, day) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const vacation = { ...apartment, activities: ["short-term-rental"] };
          const lodging = hotel;
          const item = find(lodging, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
          expect(find(hotel, title)).toBeDefined();
          expect(
            evaluate(lodging, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
            .events.filter((e) => e.title === title)
            .map((e) => e.date);
          if (day) {
            expect(events).toEqual(["2027-02-" + (day === "-1" ? "28" : day)]);
          } else {
            expect(item?.kind).toBe("prompt");
            expect(events).toEqual([]);
          }
        },
      );
    });
  } // california-city-hotel-tax-audit-60.test.ts
  {
    const cases = [
      [
        "Arcadia",
        "Los Angeles",
        "Check Arcadia’s quarterly hotel lodging tax return",
        "shorter reporting period",
        "hotel",
        null,
      ],
      [
        "Laguna Beach",
        "Orange",
        "Check Laguna Beach’s hotel room tax and final return",
        "file and pay immediately",
        "hotel",
        null,
      ],
      [
        "Sonoma",
        "Sonoma",
        "Check the City of Sonoma’s hotel lodging tax return",
        "separate from the county",
        "hotel",
        null,
      ],
      [
        "San Rafael",
        "Marin",
        "Check San Rafael’s hotel lodging tax reporting period",
        "mailing address",
        "hotel",
        null,
      ],
      [
        "Sausalito",
        "Marin",
        "File Sausalito’s monthly hotel lodging tax return by the 20th",
        "not authorization",
        "hotel",
        "20",
      ],
      [
        "Lompoc",
        "Santa Barbara",
        "Check Lompoc’s hotel lodging tax and closure filing",
        "instead of waiting",
        "hotel",
        null,
      ],
      [
        "Carpinteria",
        "Santa Barbara",
        "File Carpinteria’s quarterly lodging tax return even with no tax due",
        "even when no tax is due",
        "all",
        null,
      ],
      [
        "Morro Bay",
        "San Luis Obispo",
        "Check Morro Bay’s lodging tax reporting period",
        "shorter reporting period",
        "all",
        null,
      ],
      [
        "Alameda",
        "Alameda",
        "Check Alameda’s lodging tax reporting cycle and file the return",
        "from paying an existing balance",
        "hotel",
        null,
      ],
      [
        "West Hollywood",
        "Los Angeles",
        "Pay West Hollywood’s licensed home-sharing lodging tax monthly",
        "Licensed home-sharing operators",
        "str",
        "-1",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California home-sharing and hotel lodging filings", () => {
      it.each(cases)(
        "routes %s to the verified municipal filing",
        (city, county, title, detail, scope, day) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const vacation = { ...apartment, activities: ["short-term-rental"] };
          const lodging = scope === "str" ? vacation : hotel;
          const item = find(lodging, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
          expect(
            evaluate(lodging, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
            .events.filter((e) => e.title === title)
            .map((e) => e.date);
          if (day) {
            expect(events).toEqual(["2027-02-" + (day === "-1" ? "28" : day)]);
          } else {
            expect(item?.kind).toBe("prompt");
            expect(events).toEqual([]);
          }
        },
      );
    });
  } // california-city-hotel-tax-audit-61.test.ts
  {
    const cases = [
      [
        "Malibu",
        "Los Angeles",
        "Check Malibu’s city lodging tax reporting period",
        "different reporting period",
        "all",
        null,
      ],
      [
        "Twentynine Palms",
        "San Bernardino",
        "File Twentynine Palms’ quarterly vacation rental report even with no bookings",
        "do not submit the host’s report",
        "str",
        null,
      ],
      [
        "Winters",
        "Yolo",
        "Check Winters’ hotel lodging tax and closing return",
        "immediately if",
        "hotel",
        null,
      ],
      [
        "Benicia",
        "Solano",
        "Check Benicia’s city hotel lodging tax reporting period",
        "payment with the return",
        "hotel",
        null,
      ],
      [
        "Brisbane",
        "San Mateo",
        "File Brisbane’s monthly lodging tax return",
        "voluntary collection agreement",
        "all",
        "-1",
      ],
      [
        "Hanford",
        "Kings",
        "Check Hanford’s quarterly lodging tax return",
        "period assigned to your account",
        "all",
        null,
      ],
      [
        "Morgan Hill",
        "Santa Clara",
        "Check Morgan Hill’s hotel lodging tax return even when no tax is due",
        "even when no tax is due",
        "hotel",
        null,
      ],
      [
        "Nevada City",
        "Nevada",
        "File Nevada City’s quarterly hosted rental tax and activity reports",
        "Vrbo does not pay",
        "str",
        null,
      ],
      [
        "Oxnard",
        "Ventura",
        "Check Oxnard’s lodging tax schedule and 15-day closing return",
        "within 15 days of closure",
        "all",
        null,
      ],
      [
        "Ventura",
        "Ventura",
        "Use Ventura’s monthly hotel lodging tax return",
        "quarterly vacation-rental form",
        "hotel",
        null,
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city lodging platform and filing rules", () => {
      it.each(cases)(
        "routes %s to the verified municipal filing",
        (city, county, title, detail, scope, day) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const vacation = { ...apartment, activities: ["short-term-rental"] };
          const lodging = scope === "str" ? vacation : hotel;
          const item = find(lodging, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
          expect(
            evaluate(lodging, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
            .events.filter((e) => e.title === title)
            .map((e) => e.date);
          if (day) {
            expect(events).toEqual(["2027-02-28"]);
          } else {
            expect(item?.kind).toBe("prompt");
            expect(events).toEqual([]);
          }
        },
      );
    });
  } // california-city-hotel-tax-audit-62.test.ts
  {
    const cases = [
      [
        "Calistoga",
        "Napa",
        "Check Calistoga’s monthly lodging return and shorter reporting periods",
        "weekly or daily",
        "hotel",
      ],
      [
        "San Carlos",
        "San Mateo",
        "Check San Carlos’ lodging return after a missed payment",
        "to weekly",
        "hotel",
      ],
      [
        "Bell",
        "Los Angeles",
        "Check Bell’s quarterly hotel lodging tax and final return",
        "not Bell Gardens",
        "hotel",
      ],
      [
        "Seaside",
        "Monterey",
        "Check Seaside’s hotel lodging tax and tourism district return",
        "before relying on month-end",
        "hotel",
      ],
      [
        "Cathedral City",
        "Riverside",
        "File Cathedral City’s lodging return even with no tax collected",
        "no rent was charged",
        "hotel",
      ],
      [
        "Temecula",
        "Riverside",
        "Check Temecula’s monthly lodging tax and sale or closure filing",
        "corresponding day",
        "hotel",
      ],
      [
        "Fairfield",
        "Solano",
        "Check Fairfield’s lodging tax schedule and written notice",
        "21st or later",
        "hotel",
      ],
      [
        "Vacaville",
        "Solano",
        "Check Vacaville’s city lodging tax and final return",
        "platform collects the guest’s payment",
        "all",
      ],
      [
        "Vallejo",
        "Solano",
        "Check Vallejo’s 20th-day hotel lodging tax receipt deadline",
        "must receive",
        "hotel",
      ],
      [
        "Martinez",
        "Contra Costa",
        "Check Martinez’s quarterly hotel lodging tax and closing return",
        "property inside city limits",
        "hotel",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city lodging tax variable filing schedules", () => {
      it.each(cases)("routes %s to the verified municipal filing", (city, county, title, detail, scope) => {
        const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
        const apartment = { ...hotel, naics: "531110" };
        const vacation = { ...apartment, activities: ["short-term-rental"] };
        const lodging = hotel;
        const item = find(lodging, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "lodging_tax",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find(apartment, title)).toBeUndefined();
        expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
        expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
        expect(find(hotel, title)).toBeDefined();
        expect(
          evaluate(lodging, { asOf }).items.some(
            (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
          ),
        ).toBe(false);
        const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
          .events.filter((e) => e.title === title)
          .map((e) => e.date);
        expect(item?.kind).toBe("prompt");
        expect(events).toEqual([]);
      });
    });
  } // california-city-hotel-tax-audit-63.test.ts
  {
    const cases = [
      [
        "Port Hueneme",
        "Ventura",
        "Check Port Hueneme’s separate hotel and vacation rental returns",
        "quarterly hotel or motel",
        "all",
        null,
      ],
      [
        "Camarillo",
        "Ventura",
        "File Camarillo’s hotel lodging tax return by the 15th",
        "obtain a postmark",
        "hotel",
        "15",
      ],
      [
        "Santa Paula",
        "Ventura",
        "Check Santa Paula’s hotel lodging tax and final return",
        "closure or sale",
        "hotel",
        null,
      ],
      [
        "Fillmore",
        "Ventura",
        "Check Fillmore’s hotel or platform-based rental lodging tax cycle",
        "both platform and owner",
        "all",
        null,
      ],
      [
        "Bellflower",
        "Los Angeles",
        "Check Bellflower’s hotel lodging return and buyer’s first report",
        "from the sale date",
        "hotel",
        null,
      ],
      [
        "Bell Gardens",
        "Los Angeles",
        "Check Bell Gardens’ quarterly hotel lodging tax and closing return",
        "not the City of Bell",
        "hotel",
        null,
      ],
      [
        "Norwalk",
        "Los Angeles",
        "Check Norwalk’s lodging tax reporting period and exempt rents",
        "claim no lodging tax",
        "hotel",
        null,
      ],
      [
        "Downey",
        "Los Angeles",
        "Check Downey’s hotel room tax return and reporting cycle",
        "unincorporated Los Angeles County",
        "hotel",
        null,
      ],
      [
        "Lakewood",
        "Los Angeles",
        "Check Lakewood’s hotel and home-sharing lodging tax return",
        "home-sharing rentals",
        "all",
        null,
      ],
      [
        "Cerritos",
        "Los Angeles",
        "File Cerritos’ hotel lodging tax return by the 10th",
        "later penalty threshold",
        "hotel",
        "10",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California hotel and vacation-rental reporting differences", () => {
      it.each(cases)(
        "routes %s to the verified municipal filing",
        (city, county, title, detail, scope, day) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const vacation = { ...apartment, activities: ["short-term-rental"] };
          const lodging = hotel;
          const item = find(lodging, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
          expect(find(hotel, title)).toBeDefined();
          expect(
            evaluate(lodging, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
            .events.filter((e) => e.title === title)
            .map((e) => e.date);
          if (day) {
            expect(events).toEqual(["2027-02-" + day]);
          } else {
            expect(item?.kind).toBe("prompt");
            expect(events).toEqual([]);
          }
        },
      );
    });
  } // california-city-hotel-tax-audit-64.test.ts
  {
    const cases = [
      ["Torrance", "Los Angeles", "Check Torrance’s lodging tax and Airbnb offset", "Airbnb", "all", null],
      [
        "Pico Rivera",
        "Los Angeles",
        "Check Pico Rivera’s hotel lodging tax and closing return",
        "close immediately",
        "hotel",
        null,
      ],
      [
        "Huntington Park",
        "Los Angeles",
        "Check Huntington Park’s last working day for lodging tax",
        "last working day",
        "hotel",
        null,
      ],
      [
        "Culver City",
        "Los Angeles",
        "Check Culver City’s hotel lodging tax filing period",
        "Self-Service",
        "hotel",
        null,
      ],
      [
        "El Segundo",
        "Los Angeles",
        "Check El Segundo’s assigned lodging tax cycle before filing",
        "HdL",
        "hotel",
        null,
      ],
      [
        "Burbank",
        "Los Angeles",
        "File Burbank’s monthly hotel lodging tax return",
        "closes immediately",
        "hotel",
        "28",
      ],
      [
        "Glendale",
        "Los Angeles",
        "File Glendale’s hotel or home-sharing lodging tax by the 25th",
        "by the 25th",
        "all",
        "25",
      ],
      [
        "Inglewood",
        "Los Angeles",
        "Check Inglewood’s separate hotel and short-term rental reporting",
        "monthly short-term rental",
        "all",
        null,
      ],
      [
        "Simi Valley",
        "Ventura",
        "Check Simi Valley’s separate quarterly short-term rental permit report",
        "by the 15th",
        "str",
        null,
      ],
      [
        "Rancho Cucamonga",
        "San Bernardino",
        "Check Rancho Cucamonga’s assigned lodging tax period",
        "quarterly",
        "all",
        null,
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California hotel and vacation-rental reporting differences", () => {
      it.each(cases)(
        "routes %s to the verified municipal filing",
        (city, county, title, detail, scope, day) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const vacation = { ...apartment, activities: ["short-term-rental"] };
          const lodging = scope === "str" ? vacation : hotel;
          const item = find(lodging, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find({ ...lodging, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(Boolean(find(vacation, title))).toBe(scope !== "hotel");
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
          expect(
            evaluate(lodging, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          const events = buildCalendar(lodging, { from: "2027-02-01", to: "2027-02-28" })
            .events.filter((e) => e.title === title)
            .map((e) => e.date);
          if (day) {
            expect(events).toEqual(["2027-02-" + day]);
          } else {
            expect(item?.kind).toBe("prompt");
            expect(events).toEqual([]);
          }
        },
      );
    });
  } // california-city-hotel-tax-audit-91.test.ts
  {
    const cases = [
      ["Goleta", "Santa Barbara", "Check and file Goleta’s lodging tax return", "all"],
      ["Solvang", "Santa Barbara", "Check and file Solvang’s hotel lodging tax return", "hotel"],
      ["Buellton", "Santa Barbara", "Check and file Buellton’s hotel lodging tax return", "hotel"],
      ["Ojai", "Ventura", "Check and file Ojai’s lodging tax for authorized hotels", "hotel"],
      ["Grover Beach", "San Luis Obispo", "Confirm and file Grover Beach’s lodging tax return", "all"],
      ["Mammoth Lakes", "Mono", "Check and file Mammoth Lakes’ monthly lodging tax return", "all"],
      ["Atascadero", "San Luis Obispo", "Check and file Atascadero’s lodging tax return", "all"],
      ["Guadalupe", "Santa Barbara", "Check and file Guadalupe’s hotel lodging tax return", "hotel"],
      ["Santa Maria", "Santa Barbara", "Check and file Santa Maria’s hotel lodging tax return", "hotel"],
      ["Arroyo Grande", "San Luis Obispo", "Confirm and file Arroyo Grande’s lodging tax return", "all"],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Central Coast and Sierra lodging tax coverage", () => {
      it.each(cases)(
        "routes %s lodging filing to the city and the correct operator",
        (city, county, title, scope) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const rental = { ...apartment, activities: ["short-term-rental"] };
          const item = find(hotel, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "all");
          expect(find({ ...hotel, inUnincorporatedArea: true }, title)).toBeUndefined();
          if (county === "Santa Barbara") {
            expect(
              evaluate(hotel, { asOf }).items.some(
                (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
              ),
            ).toBe(false);
          }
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
