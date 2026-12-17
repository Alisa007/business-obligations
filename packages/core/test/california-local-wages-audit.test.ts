import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-local-wages-audit-159.test.ts
{
  const date = "2026-12-13";
  const rows = [
    [
      "city",
      "San Mateo",
      "San Mateo",
      "Pay at least the San Mateo minimum wage",
      "$18.60",
      "$19.25",
      "January 1, 2027",
    ],
    [
      "city",
      "Palo Alto",
      "Santa Clara",
      "Pay at least the Palo Alto minimum wage",
      "$18.70",
      "$19.25",
      "January 1, 2027",
    ],
    [
      "city",
      "Cupertino",
      "Santa Clara",
      "Pay at least the Cupertino minimum wage",
      "$18.70",
      "$19.25",
      "January 1, 2027",
    ],
    [
      "city",
      "San Diego",
      "San Diego",
      "Pay at least the San Diego minimum wage",
      "$17.75",
      "$18.35",
      "January 1, 2027",
    ],
    [
      "city",
      "Daly City",
      "San Mateo",
      "Pay at least the Daly City minimum wage",
      "$17.50",
      "$18.10",
      "January 1, 2027",
    ],
    [
      "city",
      "Menlo Park",
      "San Mateo",
      "Pay at least the Menlo Park minimum wage",
      "$17.55",
      "$18.05",
      "January 1, 2027",
    ],
    [
      "city",
      "Richmond",
      "Contra Costa",
      "Pay at least the Richmond minimum wage",
      "$19.18",
      "$19.61",
      "January 1, 2027",
    ],
    [
      "city",
      "Santa Rosa",
      "Sonoma",
      "Pay at least the Santa Rosa minimum wage",
      "$18.21",
      "$18.83",
      "January 1, 2027",
    ],
    [
      "county",
      "Pescadero",
      "San Mateo",
      "Pay the minimum wage for unincorporated San Mateo County work",
      "$17.95",
      "$18.58",
      "January 1, 2027",
    ],
    [
      "hospital",
      "San Diego",
      "San Diego",
      "Check San Diego’s separate hospitality minimum wage",
      "$19.00",
      "$20.50",
      "July 1, 2027",
    ],
  ] as const;
  const find = (p: BusinessProfile, title: string, asOf = date) =>
    evaluate(p, { asOf }).items.find((row) => row.title === title);
  describe("California municipal and county wage rate corrections (batch 159)", () => {
    it.each(rows)(
      "returns a scoped, dated wage: %s %s",
      (scope, city, county, title, previous, next, effective) => {
        const p: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          employeeCount: 2,
          naics: scope === "hospital" ? "721110" : "445110",
          inUnincorporatedArea: scope === "county",
        };
        const item = find(p, title);
        expect(item).toMatchObject({
          category: "payment",
          jurisdiction: scope === "county" ? "county" : "city",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
        });
        const d = item?.description ?? "";
        expect(d).toContain(previous);
        expect(d).toContain(next);
        expect(d).toContain(effective);
        expect(d.indexOf(previous)).toBeLessThan(d.indexOf(next));
        expect(find(p, title, "2027-01-01")?.description).toBe(d);
        expect(localizeText(d, es)).not.toBe(d);
        expect(item?.cost.amount ?? 0).toBe(0);
        expect(item?.due).toBeUndefined();
        expect(find({ ...p, employeeCount: 0 }, title)).toBeUndefined();
        expect(find({ ...p, inUnincorporatedArea: !p.inUnincorporatedArea }, title)).toBeUndefined();
        expect(
          buildCalendar(p, { from: "2026-12-13", to: "2027-12-31" }).events.some(
            (event) => event.title === title,
          ),
        ).toBe(false);
      },
    );
    it("distinguishes the City of San Mateo from county territory", () => {
      const p: BusinessProfile = {
        state: "CA",
        city: "San Mateo",
        county: "San Mateo",
        employeeCount: 2,
        entityType: "llc",
      };
      const cityTitle = "Pay at least the San Mateo minimum wage";
      const countyTitle = "Pay the minimum wage for unincorporated San Mateo County work";
      expect(find(p, cityTitle)).toBeDefined();
      expect(find(p, countyTitle)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true }, cityTitle)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true }, countyTitle)).toBeDefined();
    });
    it("preserves the general San Diego floor and limits the separate hospitality prompt", () => {
      const p: BusinessProfile = {
        state: "CA",
        city: "San Diego",
        county: "San Diego",
        entityType: "llc",
        employeeCount: 2,
        naics: "445110",
      };
      const title = "Check San Diego’s separate hospitality minimum wage";
      expect(find(p, "Pay at least the San Diego minimum wage")).toBeDefined();
      expect(find(p, title)).toBeUndefined();
      const h = find({ ...p, activities: ["covered-hospitality-worksite"] }, title);
      expect(h).toMatchObject({ kind: "prompt" });
      expect(h?.description).toContain("150 guest rooms");
      expect(h?.description).toContain("at least 30 days");
      expect(h?.description).toContain("$22.00");
    });
  });
}

// california-local-wages-audit-160.test.ts
{
  const date = "2026-12-13";
  const rows = [
    ["Half Moon Bay", "San Mateo", "$17.91", "$18.52", "January 1, 2027"],
    ["Hayward", "Alameda", "$17.79", "$18.39", "January 1, 2027"],
    ["Burlingame", "San Mateo", "$17.86", "$18.47", "January 1, 2027"],
    ["South San Francisco", "San Mateo", "$18.15", "$18.75", "January 1, 2027"],
    ["Belmont", "San Mateo", "$18.95", "$19.60", "January 1, 2027"],
    ["El Cerrito", "Contra Costa", "$18.82", "$19.36", "January 1, 2027"],
    ["Milpitas", "Santa Clara", "$18.50", "", "July 1, 2026"],
    ["Alameda", "Alameda", "$17.76", "", "July 1, 2026"],
    ["Fremont", "Alameda", "$18.05", "", "July 1, 2026"],
    ["Emeryville", "Alameda", "$20.34", "", "July 1, 2026"],
  ] as const;
  const find = (p: BusinessProfile, title: string, asOf = date) =>
    evaluate(p, { asOf }).items.find((row) => row.title === title);
  describe("California city wage rate corrections (batch 160)", () => {
    it.each(rows)("qualifies the wage floor in %s", (city, county, rate, upcoming, effective) => {
      const title = `Pay at least the ${city} minimum wage`;
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        employeeCount: 2,
        inUnincorporatedArea: false,
      };
      const item = find(p, title);
      expect(item).toMatchObject({
        category: "payment",
        jurisdiction: "city",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      const d = item?.description ?? "";
      expect(d).toContain(rate);
      expect(d).toContain(effective);
      if (upcoming) {
        expect(d).toContain(upcoming);
        expect(d.indexOf(rate)).toBeLessThan(d.indexOf(upcoming));
        expect(find(p, title, "2027-01-01")?.description).toBe(d);
      }
      expect(localizeText(d, es)).toContain(rate);
      expect(localizeText(d, es)).not.toBe(d);
      expect(item?.cost.amount ?? 0).toBe(0);
      expect(item?.due).toBeUndefined();
      expect(find({ ...p, employeeCount: 0 }, title)).toBeUndefined();
      expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(
        buildCalendar(p, { from: date, to: "2027-07-15" }).events.some((event) => event.title === title),
      ).toBe(false);
    });
    it("does not imply every Hayward employer pays the large employer's rate", () => {
      const p: BusinessProfile = {
        state: "CA",
        city: "Hayward",
        county: "Alameda",
        entityType: "llc",
        employeeCount: 2,
      };
      const description = find(p, "Pay at least the Hayward minimum wage")?.description ?? "";
      expect(description).toContain("26 or more");
      expect(description).toContain("25 or fewer");
      expect(description).toContain("$16.90");
      expect(description).toContain("$17.40");
      expect(description).toContain("outside Hayward");
    });
  });
}

// california-local-wages-audit-161.test.ts
{
  const date = "2026-12-13";
  const rows = [
    ["San Francisco", "San Francisco", "$19.61", "July 1, 2026"],
    ["Los Angeles", "Los Angeles", "$18.42", "July 1, 2026"],
    ["Santa Monica", "Los Angeles", "$18.47", "July 1, 2026"],
    ["West Hollywood", "Los Angeles", "$20.25", "December 31, 2026"],
    ["Berkeley", "Alameda", "$19.61", "July 1, 2026"],
    ["Mountain View", "Santa Clara", "$20.25", "January 1, 2027"],
    ["Sunnyvale", "Santa Clara", "$19.50", "January 1, 2026"],
    ["Oakland", "Alameda", "$17.34", "January 1, 2026"],
  ] as const;
  const get = (p: BusinessProfile, title: string, asOf = date) =>
    evaluate(p, { asOf }).items.find((x) => x.title === title);
  const profile = (city: string, county: string): BusinessProfile => ({
    state: "CA",
    city,
    county,
    employeeCount: 3,
    entityType: "llc",
    inUnincorporatedArea: false,
  });
  const calendarHas = (p: BusinessProfile, title: string) =>
    buildCalendar(p, { from: date, to: "2027-12-31" }).events.some((e) => e.title === title);
  describe("California municipal and agricultural wages (batch 161)", () => {
    it.each(rows)("returns a dated municipal wage in %s", (city, county, rate, effective) => {
      const title = `Pay at least the ${city} minimum wage`;
      const p = profile(city, county);
      const w = get(p, title);
      expect(w).toMatchObject({
        jurisdiction: "city",
        category: "payment",
        provenance: {
          checkedOn: expect.toSatisfy(
            (on: string) =>
              on >= (["Oakland", "Sunnyvale", "West Hollywood"].includes(city) ? "2026-12-14" : date),
          ),
        },
      });
      const d = w?.description ?? "";
      expect(d).toContain(rate);
      expect(d).toContain(effective);
      expect(localizeText(d, es)).toContain(rate);
      expect(localizeText(d, es)).not.toBe(d);
      expect(w?.cost.amount ?? 0).toBe(0);
      expect(w?.due).toBeUndefined();
      expect(get({ ...p, employeeCount: 0 }, title)).toBeUndefined();
      expect(get({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(calendarHas(p, title)).toBe(false);
    });
    it("keeps the separate Santa Monica hotel floor conditional and allows hotel worksite suppliers", () => {
      const p = profile("Santa Monica", "Los Angeles");
      const title = "Check Santa Monica's separate hotel worker minimum wage";
      expect(get({ ...p, naics: "445110" }, title)).toBeUndefined();
      for (const extra of [{ naics: "721110" }, { activities: ["hotel-property-services"] }]) {
        const row = get({ ...p, ...extra }, title);
        expect(row).toMatchObject({ kind: "prompt", jurisdiction: "city" });
        expect(row?.description).toContain("$25.00");
        expect(row?.description).toContain("July 1, 2026 through June 30, 2027");
        expect(row?.description).toContain("youth hostels");
        expect(localizeText(row?.description ?? "", es)).toContain("$25.00");
        expect(calendarHas({ ...p, ...extra }, title)).toBe(false);
      }
      expect(get({ ...p, inUnincorporatedArea: true, naics: "721110" }, title)).toBeUndefined();
    });
    it("does not apply California's higher agricultural rate to every farm worker or other states", () => {
      const p = profile("Fresno", "Fresno");
      const title = "Check California's minimum wage for certain agricultural workers";
      const candidate = { ...p, naics: "111219" };
      const a = get(candidate, title);
      expect(a).toMatchObject({ kind: "prompt", jurisdiction: "state", state: "CA", cost: { amount: 0 } });
      expect(a?.description).toContain("$20.40");
      expect(a?.description).toContain("January 1, 2027");
      expect(a?.description).toContain("same employer in the same county");
      expect(a?.description).toContain("state-approved");
      expect(localizeText(a?.description ?? "", es)).toContain("mismo empleador");
      expect(get(candidate, title, "2027-01-01")?.description).toBe(a?.description);
      expect(get({ ...p, activities: ["agricultural-employment"] }, title)).toBeDefined();
      expect(get({ ...candidate, employeeCount: 0 }, title)).toBeUndefined();
      expect(get({ ...p, naics: "445110" }, title)).toBeUndefined();
      expect(
        get(
          { state: "AZ", city: "Yuma", county: "Yuma", employeeCount: 3, entityType: "llc", naics: "111219" },
          title,
        ),
      ).toBeUndefined();
      expect(calendarHas(candidate, title)).toBe(false);
    });
    it("distinguishes Los Angeles county and city, and West Hollywood's two worker categories", () => {
      const la = profile("Los Angeles", "Los Angeles");
      expect(get(la, "Pay at least the Los Angeles minimum wage")?.description).toContain("$18.42");
      expect(get(la, "Check unincorporated Los Angeles County minimum wage")).toBeUndefined();
      expect(
        get(
          { ...la, city: "Altadena", inUnincorporatedArea: true },
          "Check unincorporated Los Angeles County minimum wage",
        )?.description,
      ).toContain("$18.47");
      const wh = get(
        profile("West Hollywood", "Los Angeles"),
        "Pay at least the West Hollywood minimum wage",
      );
      expect(wh?.description).toContain("$20.87");
      expect(wh?.description).toContain("December 31, 2026");
    });
  });
}
