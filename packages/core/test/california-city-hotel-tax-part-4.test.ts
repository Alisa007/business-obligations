import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Beverly Hills",
        "Los Angeles",
        "File Beverly Hills’ monthly hotel tax return",
        "hotel",
        "Use the city’s HdL portal to file the monthly hotel tax return and remit the tax collected from guests.",
      ],
      [
        "Diamond Bar",
        "Los Angeles",
        "Use Diamond Bar’s monthly city hotel tax form",
        "hotel",
        "The city’s form uses a monthly reporting period and lists the 30th of the following month.",
      ],
      [
        "Lawndale",
        "Los Angeles",
        "File Lawndale’s quarterly city lodging tax return",
        "hotel",
        "Report rents and tax to the City Manager on the city’s form by the last day of the month after the quarter.",
      ],
      [
        "Santa Fe Springs",
        "Los Angeles",
        "File Santa Fe Springs’ quarterly city hotel tax return",
        "hotel",
        "Report rents and remit collected tax to the city by the last day of the month after each calendar quarter.",
      ],
      [
        "City Of Industry",
        "Los Angeles",
        "File the City of Industry hotel tax return",
        "hotel",
        "Report rents and pay the tax with the city return by the last day of the month after each calendar quarter, or after a different reporting period set by the city tax administrator.",
      ],
      [
        "Brawley",
        "Imperial",
        "Check Brawley’s commercial zoning before opening a hotel or motel",
        "hotelzone",
        "The city’s commercial use table marks transient hotels and motels as permitted in C-2 and C-3 and prohibited in C-P and C-1.",
      ],
      [
        "Walnut",
        "Los Angeles",
        "File Walnut’s quarterly city hotel tax return",
        "hotel",
        "Report rents and remit tax to the city by the last day of the month following each calendar quarter, unless the city tax administrator assigns a shorter period.",
      ],
      [
        "Waterford",
        "Stanislaus",
        "File Waterford’s city hotel tax return with the city clerk",
        "hotel",
        "Use the city clerk’s form to report rents and remit the tax by the last day of the month following the quarter, unless the clerk sets a shorter period.",
      ],
      [
        "Lynwood",
        "Los Angeles",
        "Check the approved Lynwood hotel tax before filing",
        "hotel",
        "Lynwood voters approved Measure L, establishing a 12% city tax on covered hotel and motel stays.",
      ],
      [
        "La Habra Heights",
        "Los Angeles",
        "Do not offer prohibited short-term dwelling rentals in La Habra Heights",
        "str",
        "The city prohibits offering or providing a dwelling, including part of a dwelling, for 30 consecutive calendar days or less in every zoning district.",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("California city lodging returns and dwelling rental restrictions", () => {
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
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: scope === "hotel" ? "lodging_tax" : "zoning",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope === "str");
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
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
  } // california-city-hotel-tax-audit-54.test.ts
  {
    const cases = [
      [
        "Santa Barbara",
        "Santa Barbara",
        "File Santa Barbara’s monthly city lodging tax return",
        "15th calendar day",
        "15",
        "all",
      ],
      [
        "Anaheim",
        "Orange",
        "Check Anaheim’s last city business day for lodging tax",
        "last city business day",
        null,
        "all",
      ],
      [
        "Riverside",
        "Riverside",
        "File Riverside’s city lodging tax return by the 15th",
        "no rent was collected",
        "15",
        "all",
      ],
      [
        "Newport Beach",
        "Orange",
        "Check Newport Beach’s quarterly lodging tax return or assigned period",
        "assigned a different reporting period",
        null,
        "all",
      ],
      [
        "Ontario",
        "San Bernardino",
        "File Ontario’s monthly city lodging tax return",
        "credited the next business day",
        "-1",
        "all",
      ],
      [
        "South Lake Tahoe",
        "El Dorado",
        "Check South Lake Tahoe’s hotel or vacation rental lodging tax cycle",
        "A postmark by itself does not count",
        null,
        "all",
      ],
      [
        "Modesto",
        "Stanislaus",
        "File Modesto’s city lodging tax return by the 20th",
        "postmark by the 20th",
        "20",
        "all",
      ],
      [
        "Sacramento",
        "Sacramento",
        "File Sacramento’s monthly hotel lodging tax return",
        "even if no tax is due",
        "-1",
        "hotel",
      ],
      [
        "Oceanside",
        "San Diego",
        "Check Oceanside’s selected monthly or quarterly lodging tax cycle",
        "zero-dollar quarterly return",
        null,
        "all",
      ],
      [
        "Irvine",
        "Orange",
        "Check Irvine’s monthly hotel lodging tax and delivery deadline",
        "requires receipt, not just a postmark",
        null,
        "hotel",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const profile = (city: string, county: string): BusinessProfile => ({
      state: "CA",
      city,
      county,
      entityType: "llc",
      naics: "721110",
    });
    const lookup = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city lodging tax reporting", () => {
      it.each(cases)(
        "routes %s city lodging to the verified city filing",
        (city, county, title, detail, day, scope) => {
          const p = profile(city, county);
          const item = lookup(p, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(lookup({ ...p, naics: "531110" }, title)).toBeUndefined();
          expect(lookup({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
          const str = lookup({ ...p, naics: "531110", activities: ["short-term-rental"] }, title);
          if (scope === "all") {
            expect(str).toBeDefined();
          } else {
            expect(str).toBeUndefined();
          }
          const results = evaluate(p, { asOf }).items;
          expect(results.some((i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax")).toBe(
            false,
          );
          const events = buildCalendar(p, { from: "2027-02-01", to: "2027-02-28" }).events.filter(
            (e) => e.title === title,
          );
          if (day) {
            expect(events.map((e) => e.date)).toEqual(["2027-02-" + (day === "-1" ? "28" : day)]);
          } else {
            expect(item?.kind).toBe("prompt");
            expect(events).toEqual([]);
          }
        },
      );
    });
  } // california-city-hotel-tax-audit-55.test.ts
  {
    const cases = [
      [
        "Fresno",
        "Fresno",
        "Check Fresno’s city lodging tax return and assigned filing cycle",
        "filing cycle",
        "all",
      ],
      [
        "Long Beach",
        "Los Angeles",
        "File Long Beach’s monthly city lodging tax return",
        "separate monthly reporting process",
        "all",
      ],
      [
        "Palm Springs",
        "Riverside",
        "Check Palm Springs’ monthly lodging tax receipt deadline",
        "receipt, not postmark",
        "all",
      ],
      [
        "San Jose",
        "Santa Clara",
        "Check San José’s hotel lodging tax rate and filing cycle",
        "12% total",
        "hotel",
      ],
      [
        "Carlsbad",
        "San Diego",
        "Check Carlsbad’s lodging tax and platform remittance rules",
        "Vrbo/HomeAway",
        "all",
      ],
      [
        "San Luis Obispo",
        "San Luis Obispo",
        "File San Luis Obispo’s homestay lodging tax report",
        "even when Airbnb remits all the tax",
        "str",
      ],
      [
        "Berkeley",
        "Alameda",
        "Check Berkeley’s monthly lodging tax return for your rental type",
        "separate 2% enforcement fee",
        "all",
      ],
      [
        "Santa Cruz",
        "Santa Cruz",
        "Check Santa Cruz’s last-business-day lodging tax deadline",
        "last business day",
        "all",
      ],
      [
        "Napa",
        "Napa",
        "Check Napa’s second-month deadline for lodging tax",
        "October is due December 10",
        "all",
      ],
      [
        "Ventura",
        "Ventura",
        "File Ventura’s quarterly short-term vacation rental tax return",
        "including quarters with zero rent",
        "str",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California separate city lodging tax return pathways", () => {
      it.each(cases)(
        "routes %s to its city return for covered lodging",
        (city, county, title, detail, scope) => {
          const hotel: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "721110" };
          const apartment = { ...hotel, naics: "531110" };
          const shortStay = { ...apartment, activities: ["short-term-rental"] };
          const included = scope === "str" ? shortStay : hotel;
          const item = find(included, title);
          expect(item).toMatchObject({
            kind: "prompt",
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find({ ...included, inUnincorporatedArea: true }, title)).toBeUndefined();
          expect(Boolean(find(hotel, title))).toBe(scope !== "str");
          expect(Boolean(find(shortStay, title))).toBe(scope !== "hotel");
          expect(
            evaluate(included, { asOf }).items.some(
              (i) => i.jurisdiction === "county" && i.obligationType === "lodging_tax",
            ),
          ).toBe(false);
          expect(
            buildCalendar(included, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
              (e) => e.title === title,
            ),
          ).toEqual([]);
        },
      );
    });
  } // california-city-hotel-tax-audit-56.test.ts
  {
    const cases = [
      [
        "Mountain View",
        "Santa Clara",
        "Check Mountain View’s quarterly lodging tax filing",
        "timely receipt or postmark",
        "all",
        null,
      ],
      [
        "Monterey",
        "Monterey",
        "Check Monterey’s city lodging tax return and 15th-day deadline",
        "15th of the following month",
        "all",
        null,
      ],
      [
        "Santa Clara",
        "Santa Clara",
        "Check Santa Clara’s quarterly city lodging tax and district charges",
        "unless Finance assigns a shorter period",
        "all",
        null,
      ],
      [
        "Visalia",
        "Tulare",
        "File Visalia’s monthly city lodging tax return",
        "includes permitted short-term rentals",
        "all",
        "-1",
      ],
      [
        "Sunnyvale",
        "Santa Clara",
        "Check Sunnyvale’s lodging tax receipt deadline and platform coverage",
        "a postmark is not enough",
        "all",
        null,
      ],
      [
        "Bakersfield",
        "Kern",
        "Check Bakersfield’s city lodging tax return in the filing portal",
        "not the balance-only payment option",
        "all",
        null,
      ],
      [
        "Santa Rosa",
        "Sonoma",
        "Check Santa Rosa’s quarterly lodging tax return and tourism assessments",
        "no qualifying rents",
        "all",
        null,
      ],
      [
        "Pismo Beach",
        "San Luis Obispo",
        "Check Pismo Beach’s monthly lodging tax return and receipt deadline",
        "even without rent or tax",
        "all",
        null,
      ],
      [
        "Chico",
        "Butte",
        "File Chico’s monthly city lodging tax return",
        "last day of the following month",
        "all",
        "-1",
      ],
      [
        "Palm Desert",
        "Riverside",
        "File Palm Desert’s monthly short-term rental lodging tax return",
        "but not the separate 1% tourism assessment",
        "str",
        "-1",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city lodging deadlines and filing routes", () => {
      it.each(cases)("routes %s to the verified city filing", (city, county, title, detail, scope, day) => {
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
        expect(find(vacation, title)).toBeDefined();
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
      });
    });
  } // california-city-hotel-tax-audit-57.test.ts
  {
    const cases = [
      [
        "Truckee",
        "Nevada",
        "Check Truckee’s quarterly town lodging tax return",
        "even without rentals",
        "all",
        null,
      ],
      [
        "Paso Robles",
        "San Luis Obispo",
        "File Paso Robles’ monthly city lodging tax return",
        "even if no tax is due",
        "all",
        "-1",
      ],
      [
        "San Mateo",
        "San Mateo",
        "File San Mateo’s city lodging tax return by month-end",
        "HdL filing route",
        "all",
        "-1",
      ],
      [
        "Davis",
        "Yolo",
        "Check Davis’ quarterly city lodging tax return",
        "shorter filing period",
        "all",
        null,
      ],
      [
        "Seaside",
        "Monterey",
        "File Seaside’s short-term rental lodging tax return by the 15th",
        "15th of the following month",
        "str",
        "15",
      ],
      [
        "San Bruno",
        "San Mateo",
        "Check San Bruno’s hotel lodging tax reporting period",
        "publishes a monthly hotel form",
        "hotel",
        null,
      ],
      [
        "Orange",
        "Orange",
        "File the City of Orange’s monthly lodging tax return",
        "owners portal",
        "all",
        "-1",
      ],
      [
        "Fullerton",
        "Orange",
        "Check Fullerton’s city lodging tax return and reporting period",
        "shorter period",
        "all",
        null,
      ],
      [
        "San Bernardino",
        "San Bernardino",
        "File San Bernardino’s city hotel lodging tax return by the 25th",
        "25th of the following month",
        "hotel",
        "25",
      ],
      [
        "Burlingame",
        "San Mateo",
        "File Burlingame’s city lodging tax return through HdL",
        "its own filing route",
        "all",
        "-1",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California local lodging tax reporting and scope", () => {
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
          if (city === "Truckee") {
            expect(find({ ...hotel, county: "Placer" }, title)).toBeDefined();
          }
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
  } // california-city-hotel-tax-audit-58.test.ts
  {
    const cases = [
      [
        "South San Francisco",
        "San Mateo",
        "File South San Francisco’s monthly hotel lodging tax return",
        "conference center tax",
        "hotel",
        "-1",
      ],
      [
        "Redwood City",
        "San Mateo",
        "Check Redwood City’s lodging tax reporting cycle",
        "hotel portal offers monthly remittance",
        "all",
        null,
      ],
      [
        "Upland",
        "San Bernardino",
        "Check Upland’s quarterly lodging tax return and closure filing",
        "no matching date",
        "all",
        null,
      ],
      [
        "Redding",
        "Shasta",
        "File Redding’s monthly city lodging tax return by the 20th",
        "20th of the following month",
        "all",
        "20",
      ],
      [
        "Clovis",
        "Fresno",
        "Check Clovis’ quarterly hotel room tax dates",
        "after which tax is delinquent",
        "hotel",
        null,
      ],
      [
        "Roseville",
        "Placer",
        "Check Roseville’s city lodging tax reporting period",
        "submit the return and payment immediately",
        "all",
        null,
      ],
      [
        "Garden Grove",
        "Orange",
        "Check Garden Grove’s hotel visitors tax and dormant-period exception",
        "prior 90 days",
        "hotel",
        null,
      ],
      [
        "Buena Park",
        "Orange",
        "Check Buena Park’s lodging tax cycle and earlier business-day cutoff",
        "preceding business day",
        "all",
        null,
      ],
      [
        "Costa Mesa",
        "Orange",
        "Check Costa Mesa’s city lodging tax reporting period",
        "different reporting period",
        "hotel",
        null,
      ],
      [
        "San Clemente",
        "Orange",
        "File San Clemente’s quarterly short-term lodging tax return",
        "30 calendar days",
        "str",
        null,
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California local lodging tax reporting and scope", () => {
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
  }
}
