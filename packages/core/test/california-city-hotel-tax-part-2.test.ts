import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Chula Vista",
        "San Diego",
        "Use Chula Vista’s monthly city lodging tax return",
        "all",
        "longer occupancies",
      ],
      [
        "Escondido",
        "San Diego",
        "File Escondido’s monthly hotel or short-term rental lodging tax return",
        "all",
        "next business day",
      ],
      [
        "El Cajon",
        "San Diego",
        "File El Cajon’s city lodging tax return through its filing portal",
        "all",
        "city treasurer",
      ],
      [
        "Encinitas",
        "San Diego",
        "Check Encinitas’ separate lodging tax schedules for hotels and rentals",
        "all",
        "no rental activity",
      ],
      [
        "San Marcos",
        "San Diego",
        "Use San Marcos’ city hotel and bed-and-breakfast lodging tax return",
        "hotel",
        "bed-and-breakfasts",
      ],
      [
        "Santee",
        "San Diego",
        "Check Santee’s quarterly hotel lodging tax return and closeout",
        "hotel",
        "business stops operating",
      ],
      [
        "La Mesa",
        "San Diego",
        "Use La Mesa’s quarterly lodging tax form or online account",
        "hotel",
        "account number and PIN",
      ],
      [
        "National City",
        "San Diego",
        "Use National City’s monthly lodging tax return",
        "hotel",
        "payment becomes delinquent",
      ],
      [
        "Poway",
        "San Diego",
        "Check Poway’s city hotel lodging tax return and mailing cutoff",
        "hotel",
        "postmark and addressing",
      ],
      [
        "Del Mar",
        "San Diego",
        "Use Del Mar’s monthly city lodging tax filing for your property type",
        "all",
        "Rentalscape",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("San Diego County cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-108.test.ts
  {
    const cases = [
      [
        "Vista",
        "San Diego",
        "Check Vista’s city lodging tax account for short-term rentals",
        "str",
        "correct property account",
      ],
      [
        "Coronado",
        "San Diego",
        "Check Coronado’s monthly city hotel lodging tax return",
        "hotel",
        "City Treasurer",
      ],
      [
        "Imperial Beach",
        "San Diego",
        "File Imperial Beach’s monthly city lodging tax return",
        "all",
        "return submission and payment",
      ],
      [
        "Lemon Grove",
        "San Diego",
        "Check Lemon Grove’s city lodging tax return for hotels and home-sharing",
        "all",
        "coordinate collection and remittance",
      ],
      [
        "Solana Beach",
        "San Diego",
        "Use Solana Beach’s monthly lodging tax filing",
        "all",
        "Resident Access",
      ],
      [
        "El Centro",
        "Imperial",
        "Use El Centro’s quarterly city hotel lodging tax return",
        "hotel",
        "not the Imperial County return",
      ],
      [
        "Calexico",
        "Imperial",
        "File Calexico’s quarterly hotel lodging tax return even with no tax",
        "hotel",
        "no tax was due or collected",
      ],
      [
        "Holtville",
        "Imperial",
        "File Holtville’s quarterly city hotel lodging tax return",
        "hotel",
        "remit the full tax",
      ],
      [
        "Salinas",
        "Monterey",
        "Check Salinas’ city lodging tax and shorter reporting periods",
        "hotel",
        "five days",
      ],
      [
        "Lemoore",
        "Kings",
        "Use Lemoore’s quarterly city hotel lodging tax return",
        "hotel",
        "Finance Director",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Southern and Central California cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-109.test.ts
  {
    const cases = [
      [
        "Mount Shasta",
        "Siskiyou",
        "Confirm Mount Shasta’s lodging tax due date on the city account",
        "all",
        "30-day cutoff",
      ],
      [
        "Dunsmuir",
        "Siskiyou",
        "Report Dunsmuir lodging receipts quarterly even when Airbnb pays the tax",
        "all",
        "exclusively on Airbnb",
      ],
      [
        "Weed",
        "Siskiyou",
        "Check Weed’s city lodging tax and tourism assessment separately",
        "hotel",
        "different due dates",
      ],
      [
        "Yreka",
        "Siskiyou",
        "Check Yreka’s lodging reporting period in the city portal",
        "hotel",
        "also refers to monthly reporting",
      ],
      [
        "Etna",
        "Siskiyou",
        "Use Etna’s city lodging tax filing for hotels and short-term rentals",
        "all",
        "city clerk",
      ],
      [
        "Carmel",
        "Monterey",
        "Check Carmel-by-the-Sea’s every-other-month lodging tax return",
        "hotel",
        "two-month reporting periods",
      ],
      [
        "King City",
        "Monterey",
        "Use King City’s monthly hotel lodging tax return",
        "hotel",
        "not the Monterey County quarterly form",
      ],
      [
        "Greenfield",
        "Monterey",
        "Check Greenfield’s city lodging tax filing for lodging managers",
        "hotel",
        "residence inns",
      ],
      [
        "Gonzales",
        "Monterey",
        "File Gonzales’ quarterly city hotel lodging tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Avenal",
        "Kings",
        "Check Avenal’s quarterly city hotel lodging tax return and payment dates",
        "hotel",
        "delinquent after the last day",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Siskiyou, Monterey, and Kings county cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-110.test.ts
  {
    const cases = [
      [
        "Daly City",
        "San Mateo",
        "File Daly City’s quarterly lodging tax return",
        "all",
        "qualifying deductions",
      ],
      [
        "Milpitas",
        "Santa Clara",
        "File Milpitas’s monthly city lodging tax return",
        "all",
        "last day of the following month",
      ],
      [
        "Menlo Park",
        "San Mateo",
        "Use Menlo Park’s monthly city lodging tax filing",
        "all",
        "register for a city account",
      ],
      [
        "Belmont",
        "San Mateo",
        "Check Belmont’s quarterly city hotel tax return",
        "hotel",
        "shorter reporting period",
      ],
      [
        "Millbrae",
        "San Mateo",
        "Check Millbrae’s lodging tax return and platform reporting",
        "all",
        "tenth day of each month",
      ],
      [
        "Half Moon Bay",
        "San Mateo",
        "Confirm Half Moon Bay’s city lodging tax period and district assessment",
        "all",
        "city-business-day cutoff",
      ],
      [
        "Union City",
        "Alameda",
        "Check Union City’s hotel and short-term rental tax filing rules",
        "all",
        "exclusively through Airbnb",
      ],
      [
        "Hayward",
        "Alameda",
        "Check Hayward’s city hotel tax and emergency services charge",
        "hotel",
        "Emergency Services Facilities Tax",
      ],
      [
        "Livermore",
        "Alameda",
        "File Livermore’s city lodging tax on the correct cycle",
        "all",
        "only accepts quarterly payments",
      ],
      [
        "Albany",
        "Alameda",
        "File Albany’s quarterly city hotel tax return",
        "hotel",
        "when operations cease",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Bay Area cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-111.test.ts
  {
    const cases = [
      ["Fremont", "Alameda", "File Fremont’s monthly city lodging tax return", "all", "shorter period"],
      [
        "San Leandro",
        "Alameda",
        "Check San Leandro’s hotel and hosted rental tax instructions",
        "all",
        "hosted short-term rental program",
      ],
      ["Newark", "Alameda", "File Newark’s quarterly city hotel tax return", "hotel", "Newark Finance"],
      [
        "Emeryville",
        "Alameda",
        "File Emeryville’s monthly city hotel tax return",
        "hotel",
        "monthly collection reporting",
      ],
      ["Dublin", "Alameda", "File Dublin’s quarterly city hotel tax return", "hotel", "ceases operating"],
      [
        "Palo Alto",
        "Santa Clara",
        "File Palo Alto’s monthly hotel tax return even if no tax is due",
        "hotel",
        "zero-tax return",
      ],
      [
        "Gilroy",
        "Santa Clara",
        "Check Gilroy’s city lodging tax and tourism assessment",
        "all",
        "tourism district assessment",
      ],
      [
        "Cupertino",
        "Santa Clara",
        "Confirm Cupertino’s city hotel tax reporting period",
        "hotel",
        "quarterly filing",
      ],
      [
        "Campbell",
        "Santa Clara",
        "Check Campbell’s monthly city hotel tax return",
        "hotel",
        "within 30 days",
      ],
      [
        "Los Gatos",
        "Santa Clara",
        "File Los Gatos’s quarterly lodging return even when no tax is owed",
        "all",
        "Airbnb remits all tax",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Alameda and Santa Clara County cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-112.test.ts
  {
    const cases = [
      [
        "Antioch",
        "Contra Costa",
        "File Antioch’s quarterly city hotel lodging tax return",
        "hotel",
        "final return and payment",
      ],
      [
        "Concord",
        "Contra Costa",
        "Check Concord’s monthly hotel lodging tax and tourism assessment",
        "hotel",
        "separate tourism district assessment",
      ],
      [
        "Richmond",
        "Contra Costa",
        "File Richmond’s city lodging tax for hotels and short-term rentals",
        "all",
        "hosts using online platforms",
      ],
      [
        "San Ramon",
        "Contra Costa",
        "File San Ramon’s quarterly hotel tax return even without receipts",
        "hotel",
        "collected no rent",
      ],
      [
        "Pittsburg",
        "Contra Costa",
        "File Pittsburg’s quarterly city hotel tax return",
        "hotel",
        "rents charged and received",
      ],
      [
        "Pleasanton",
        "Alameda",
        "Check Pleasanton’s quarterly city hotel tax filing",
        "hotel",
        "rate applicable to the stay",
      ],
      [
        "Walnut Creek",
        "Contra Costa",
        "Use Walnut Creek’s quarterly city hotel tax return",
        "hotel",
        "within Walnut Creek city limits",
      ],
      [
        "Watsonville",
        "Santa Cruz",
        "Check Watsonville’s quarterly return and monthly no-rental filing",
        "all",
        "month without rentals",
      ],
      [
        "Scotts Valley",
        "Santa Cruz",
        "File Scotts Valley’s monthly city hotel tax return",
        "hotel",
        "preceding month’s lodging return",
      ],
      [
        "Capitola",
        "Santa Cruz",
        "File Capitola’s monthly lodging tax even with no rent",
        "all",
        "July 2026 reporting period",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Alameda, Contra Costa and Santa Cruz County cities lodging tax filing coverage", () => {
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
  } // california-city-hotel-tax-audit-113.test.ts
  {
    const cases = [
      ["Oakley", "Contra Costa", "File Oakley’s quarterly city lodging tax return", "closing return"],
      [
        "Danville",
        "Contra Costa",
        "Use Danville’s quarterly town lodging tax return",
        "not on a county return",
      ],
      ["Clayton", "Contra Costa", "Check Clayton’s quarterly city hotel tax return", "City Clerk"],
      [
        "El Cerrito",
        "Contra Costa",
        "File El Cerrito’s quarterly hotel or motel lodging tax",
        "hotel or motel location",
      ],
      [
        "Hercules",
        "Contra Costa",
        "Report and remit Hercules’s quarterly city lodging tax",
        "remit the full tax",
      ],
      [
        "Pleasant Hill",
        "Contra Costa",
        "File Pleasant Hill’s quarterly city hotel tax return",
        "ceases operating",
      ],
      [
        "San Pablo",
        "Contra Costa",
        "File San Pablo’s monthly city hotel tax on taxable rent",
        "travel agency commissions",
      ],
      [
        "Saratoga",
        "Santa Clara",
        "Check Saratoga’s assigned hotel tax reporting period",
        "exemption summary",
      ],
      [
        "Los Altos",
        "Santa Clara",
        "Check Los Altos’s quarterly city hotel tax and special agreements",
        "estimated-payment agreement",
      ],
      [
        "East Palo Alto",
        "San Mateo",
        "Check East Palo Alto’s receipts-based city hotel tax schedule",
        "outside the stated ranges",
      ],
    ] as const;
    const asOf = "2026-12-12";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (item) => item.ruleId === "local.seeded-city" && item.title === title,
      );
    describe("Contra Costa, San Mateo and Santa Clara County cities lodging tax filing coverage", () => {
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
          const operator = hotel;
          const item = find(operator, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            obligationType: "lodging_tax",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.description).toContain(detail);
          expect(find(apartment, title)).toBeUndefined();
          expect(find(rental, title)).toBeUndefined();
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
