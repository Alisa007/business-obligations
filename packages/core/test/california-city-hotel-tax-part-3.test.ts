import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Rocklin",
        "Placer",
        "Choose Rocklin’s hotel or vacation rental tax return",
        "all",
        "quarterly hotel returns",
      ],
      [
        "Petaluma",
        "Sonoma",
        "File Petaluma’s monthly city lodging tax return",
        "all",
        "unincorporated Sonoma County program",
      ],
      [
        "Rohnert Park",
        "Sonoma",
        "Check Rohnert Park’s monthly city lodging tax return",
        "hotel",
        "immediately on closure",
      ],
      [
        "Auburn",
        "Placer",
        "Check Auburn’s city lodging return for hotels and short-term rentals",
        "all",
        "alternative cutoffs",
      ],
      [
        "Loomis",
        "Placer",
        "Confirm Loomis’s town hotel tax filing cutoff",
        "hotel",
        "both the quarter close and the month after it",
      ],
      [
        "Sebastopol",
        "Sonoma",
        "Use Sebastopol’s city lodging return and check the tourism form",
        "hotel",
        "sold or suspended",
      ],
      [
        "Colma",
        "San Mateo",
        "File Colma’s town lodging tax return even if no tax is due",
        "hotel",
        "no tax was due or collected",
      ],
      [
        "Cotati",
        "Sonoma",
        "Check Cotati’s city filing period and tourism assessment",
        "hotel",
        "quarterly default",
      ],
      [
        "Healdsburg",
        "Sonoma",
        "Check Healdsburg’s monthly lodging tax and tourism assessment deadline",
        "hotel",
        "prior-business-day cutoff",
      ],
      [
        "Windsor",
        "Sonoma",
        "File Windsor’s monthly town lodging tax and reconcile platform receipts",
        "all",
        "cleaning fees",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Placer, San Mateo and Sonoma County cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-115.test.ts
  {
    const cases = [
      [
        "Stockton",
        "San Joaquin",
        "File Stockton’s quarterly city hotel lodging tax return",
        "hotel",
        "unincorporated county return",
      ],
      ["Tracy", "San Joaquin", "Use Tracy’s quarterly city hotel tax portal", "hotel", "city filing service"],
      [
        "Manteca",
        "San Joaquin",
        "Check Manteca’s city lodging tax and short-term rental documentation",
        "all",
        "proof of remittance",
      ],
      [
        "Lodi",
        "San Joaquin",
        "File Lodi’s quarterly lodging tax and check its tourism assessment",
        "all",
        "separate tourism improvement district assessment",
      ],
      [
        "Lathrop",
        "San Joaquin",
        "Confirm Lathrop’s assigned city hotel tax reporting cycle",
        "hotel",
        "heading refers to a monthly return",
      ],
      [
        "Ripon",
        "San Joaquin",
        "File Ripon’s quarterly city lodging tax return",
        "hotel",
        "not to the county",
      ],
      [
        "Rancho Cordova",
        "Sacramento",
        "Use Rancho Cordova’s monthly city lodging tax instructions",
        "hotel",
        "mentions quarterly setup",
      ],
      [
        "Citrus Heights",
        "Sacramento",
        "File Citrus Heights’s quarterly city lodging tax return",
        "hotel",
        "not Sacramento County’s instructions",
      ],
      [
        "West Sacramento",
        "Yolo",
        "File West Sacramento’s quarterly lodging tax through its city processor",
        "hotel",
        "rather than sending a return to City Hall",
      ],
      ["Galt", "Sacramento", "File Galt’s quarterly city hotel lodging tax", "hotel", "inside Galt"],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Sacramento, San Joaquin and Yolo County cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-116.test.ts
  {
    const cases = [
      [
        "Shasta Lake",
        "Shasta",
        "File Shasta Lake’s quarterly city lodging tax return",
        "all",
        "separate short-term rental return",
      ],
      [
        "Oroville",
        "Butte",
        "Check Oroville’s monthly hotel lodging return and small-balance exception",
        "hotel",
        "quarterly backstop",
      ],
      [
        "Paradise",
        "Butte",
        "File Paradise’s quarterly town lodging tax return",
        "all",
        "separate from the rental permit",
      ],
      ["Anderson", "Shasta", "File Anderson’s city lodging tax return", "hotel", "gross and exempt rents"],
      [
        "Gridley",
        "Butte",
        "Check Gridley’s city lodging tax collection and return",
        "hotel",
        "when the guest pays the rent",
      ],
      [
        "Rio Vista",
        "Solano",
        "File Rio Vista’s quarterly city hotel tax return",
        "hotel",
        "Rio Vista Finance",
      ],
      [
        "Escalon",
        "San Joaquin",
        "File Escalon’s quarterly city hotel lodging tax",
        "hotel",
        "not just the amount of tax",
      ],
      [
        "Isleton",
        "Sacramento",
        "Check Isleton’s city lodging tax quarter-end payment and delinquency",
        "hotel",
        "payable at quarter-end",
      ],
      [
        "Point Arena",
        "Mendocino",
        "Check Point Arena’s city lodging cycle by operator type",
        "all",
        "platform does not collect payment",
      ],
      [
        "Sutter Creek",
        "Amador",
        "Check Sutter Creek’s monthly city hotel tax reporting",
        "hotel",
        "monthly city tax submission",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Northern California city and town filings lodging tax filing coverage", () => {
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
            provenance: {
              checkedOn: expect.toSatisfy(
                (on: string) => on >= (city === "Point Arena" ? "2026-12-15" : asOf),
              ),
            },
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
  } // california-city-hotel-tax-audit-117.test.ts
  {
    const cases = [
      [
        "Plymouth",
        "Amador",
        "File Plymouth’s quarterly city lodging tax return",
        "all",
        "shorter reporting period",
      ],
      [
        "Amador City",
        "Amador",
        "Check Amador City’s lodging tax filing period by receipts",
        "hotel",
        "prior-year gross receipts",
      ],
      [
        "Colfax",
        "Placer",
        "Check Colfax’s city lodging tax collection and filing",
        "all",
        "booking intermediaries",
      ],
      [
        "Susanville",
        "Lassen",
        "File Susanville’s quarterly city lodging tax return",
        "hotel",
        "when operations stop",
      ],
      [
        "Portola",
        "Plumas",
        "File Portola’s city short-term-rental lodging tax return",
        "rental",
        "distinguishes payment due",
      ],
      ["Avalon", "Los Angeles", "File Avalon’s monthly city lodging tax report", "all", "last business day"],
      [
        "Big Bear Lake",
        "San Bernardino",
        "File Big Bear Lake’s monthly lodging tax and tourism assessment",
        "all",
        "no rental income",
      ],
      [
        "Hermosa Beach",
        "Los Angeles",
        "File Hermosa Beach’s city lodging tax return",
        "all",
        "exemption paperwork",
      ],
      [
        "Manhattan Beach",
        "Los Angeles",
        "Check Manhattan Beach’s monthly hotel tax return and quarterly exception",
        "hotel",
        "prior approval",
      ],
      [
        "Calabasas",
        "Los Angeles",
        "File the Calabasas monthly city lodging tax return",
        "hotel",
        "different reporting period",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("California city lodging tax turnover and operator coverage", () => {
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
          const operator = scope === "rental" ? rental : hotel;
          const item = find(operator, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope !== "hotel");
          expect(Boolean(find(hotel, title))).toBe(scope !== "rental");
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
  } // california-city-hotel-tax-audit-118.test.ts
  {
    const cases = [
      [
        "Needles",
        "San Bernardino",
        "File Needles’ monthly city lodging tax return",
        "all-rv",
        "within 30 days",
      ],
      ["Blythe", "Riverside", "Use Blythe’s monthly city hotel tax return", "hotel", "some registrations"],
      [
        "Bishop",
        "Inyo",
        "File Bishop’s city lodging tax and tourism assessment return",
        "all",
        "separate short-term rental form",
      ],
      [
        "Soledad",
        "Monterey",
        "File Soledad’s quarterly city hotel lodging tax return",
        "hotel",
        "fillable city return",
      ],
      [
        "Marysville",
        "Yuba",
        "File Marysville’s quarterly city hotel lodging tax return",
        "hotel",
        "when the business closes",
      ],
      [
        "Alturas",
        "Modoc",
        "File Alturas’ quarterly city lodging tax return",
        "hotel-rv",
        "overnight trailer parks",
      ],
      [
        "Oakdale",
        "Stanislaus",
        "File Oakdale’s city hotel lodging tax return",
        "hotel",
        "when collecting rent",
      ],
      [
        "Westlake Village",
        "Los Angeles",
        "File Westlake Village’s monthly city hotel tax return",
        "hotel",
        "explain any adjustments",
      ],
      [
        "Patterson",
        "Stanislaus",
        "File Patterson’s city lodging tax return for hotels and RV parks",
        "hotel-rv",
        "hotels and RV parks",
      ],
      ["Ione", "Amador", "File Ione’s quarterly city hotel lodging tax return", "hotel", "operations cease"],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("California city lodging returns including RV parks", () => {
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
          const rvPark = { ...hotel, naics: "721211" };
          const operator = hotel;
          const item = find(operator, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(Boolean(find(rental, title))).toBe(scope.startsWith("all"));
          expect(Boolean(find(rvPark, title))).toBe(scope.endsWith("-rv"));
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
  } // california-city-hotel-tax-audit-119.test.ts
  {
    const cases = [
      ["Corona", "Riverside", "File Corona’s monthly city hotel tax return", "hotel", "must receive"],
      [
        "Lancaster",
        "Los Angeles",
        "File Lancaster’s hotel lodging tax and tourism district return",
        "hotel",
        "if the property is in the district",
      ],
      [
        "Palmdale",
        "Los Angeles",
        "File Palmdale’s monthly city hotel tax return even with no tax due",
        "hotel",
        "even if no tax is due",
      ],
      [
        "Pomona",
        "Los Angeles",
        "File Pomona’s monthly city lodging tax using the right return",
        "all",
        "separate short-term rental portal",
      ],
      [
        "Santa Clarita",
        "Los Angeles",
        "Check Santa Clarita’s city hotel tax filing period",
        "hotel",
        "quarterly city lodging return",
      ],
      [
        "Thousand Oaks",
        "Ventura",
        "File Thousand Oaks’ monthly city lodging tax and check the district assessment",
        "hotel",
        "next-business-day delinquency",
      ],
      [
        "Moreno Valley",
        "Riverside",
        "File Moreno Valley’s monthly city hotel tax return",
        "hotel",
        "last working day",
      ],
      [
        "Whittier",
        "Los Angeles",
        "File Whittier’s quarterly city lodging tax return",
        "all",
        "City Treasurer",
      ],
      [
        "Hawthorne",
        "Los Angeles",
        "File Hawthorne’s quarterly city lodging tax return",
        "all",
        "short-term rental accounts",
      ],
      [
        "Redlands",
        "San Bernardino",
        "Check Redlands’ city hotel tax return and filing schedule",
        "hotel",
        "Revenue Division",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("California city lodging returns and local filing schedules", () => {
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
          expect(Boolean(find(rental, title))).toBe(scope.startsWith("all"));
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
  } // california-city-hotel-tax-audit-120.test.ts
  {
    const cases = [
      [
        "Mission Viejo",
        "Orange",
        "File Mission Viejo’s quarterly city lodging tax",
        "all",
        "Use the city’s hotel or motel return, or its separate registration and payment portal for short-term rentals.",
      ],
      [
        "Turlock",
        "Stanislaus",
        "File Turlock’s city hotel tax return and payment",
        "hotel",
        "Report rents and remit the tax to the city Finance Office by the last day of the month after each calendar quarter, unless the Finance Director assigns a shorter period.",
      ],
      [
        "Ceres",
        "Stanislaus",
        "Check Ceres’ quarterly city hotel tax filing",
        "hotel",
        "The city code requires the operator to report rents and remit collected tax by the last day of the month after a calendar quarter, unless the city Tax Administrator sets a shorter period.",
      ],
      [
        "Glendora",
        "Los Angeles",
        "File Glendora’s quarterly city lodging tax return",
        "all",
        "Use the city’s HdL lodging portal for hotel and short-term rental returns.",
      ],
      [
        "La Verne",
        "Los Angeles",
        "File La Verne’s quarterly city hotel tax return",
        "hotel",
        "Report rents and remit the tax on the city Finance Officer’s form by the last day of the month following each calendar quarter, unless the Finance Officer assigns a shorter period.",
      ],
      [
        "Agoura Hills",
        "Los Angeles",
        "File Agoura Hills’ quarterly city hotel tax return",
        "hotel",
        "Use the city’s quarterly return.",
      ],
      [
        "Riverbank",
        "Stanislaus",
        "File Riverbank’s quarterly city hotel tax return",
        "hotel",
        "File and remit with the city Tax Administrator by the last day of the month following each calendar quarter unless a shorter reporting period is assigned.",
      ],
      [
        "Sanger",
        "Fresno",
        "File Sanger’s quarterly city hotel tax return",
        "hotel",
        "The city code sets quarterly remittances payable on the first day of the month after the quarter and delinquent after that month’s last day.",
      ],
      [
        "Redondo Beach",
        "Los Angeles",
        "Check Redondo Beach’s city hotel tax filing period",
        "hotel",
        "City staff report monthly hotel-tax billing for assessed hotels in the tourism district, where the district assessment is paid with the tax.",
      ],
      [
        "Yuba City",
        "Sutter",
        "File Yuba City’s hotel and motel surcharge return",
        "hotel",
        "File the city surcharge return and remit the amount collected by the last day of the month following the calendar quarter, unless the Director of Administrative Services sets a shorter period.",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("California city lodging returns and local filing schedules", () => {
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
          expect(Boolean(find(rental, title))).toBe(scope.startsWith("all"));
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
