import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-14";
const rows = [
  [
    "East Palo Alto",
    "San Mateo",
    "Pay at least the East Palo Alto minimum wage",
    "$18.50",
    "https://www.cityofepa.org/econdev/page/local-minimum-wage",
  ],
  [
    "Foster City",
    "San Mateo",
    "Pay at least the Foster City minimum wage",
    "$18.36",
    "https://www.fostercity.org/288/City-of-Foster-City-Minimum-Wage-Ordinan",
  ],
  [
    "Los Altos",
    "Santa Clara",
    "Pay at least the Los Altos minimum wage",
    "$19.25",
    "https://www.losaltosca.gov/511/Minimum-Wage",
  ],
  [
    "Novato",
    "Marin",
    "Pay at least the Novato minimum wage",
    "$18.25",
    "https://complyright.com/downloads/cr/posterimages/E000117.pdf#page=1",
  ],
  [
    "Oakland",
    "Alameda",
    "Pay at least the Oakland minimum wage",
    "$17.40",
    "https://www.dir.ca.gov/DIRNews/2026/2026-66.html",
  ],
  [
    "Redwood City",
    "San Mateo",
    "Pay at least the Redwood City minimum wage",
    "$19.30",
    "https://complyright.com/downloads/cr/posterimages/E000101.pdf#page=1",
  ],
  [
    "San Carlos",
    "San Mateo",
    "Pay at least the San Carlos minimum wage",
    "$18.35",
    "https://www.cityofsancarlos.org/business/minimum_wage.php",
  ],
  [
    "Santa Clara",
    "Santa Clara",
    "Pay at least the Santa Clara minimum wage",
    "$19.25",
    "https://content.govdelivery.com/accounts/CASANTACLARA/bulletins/42e1374",
  ],
  ["Sonoma", "Sonoma", "Pay at least the Sonoma minimum wage", "$19.10", "https://www.sonomacity.org/wages/"],
  [
    "Sunnyvale",
    "Santa Clara",
    "Pay at least the Sunnyvale minimum wage",
    "$20.05",
    "https://sunnyvaleca.legistar.com/MeetingDetail.aspx?G=FA76FAAA-7A74-41EA-9143-F2DB1947F9A5&GID=270&LEGID=4531",
  ],
] as const;
describe("California municipal wage notices (batch 209)", () => {
  it.each(rows)("scopes the wage in %s", (city, county, title, rate, source) => {
    const p: BusinessProfile = {
      state: "CA",
      county,
      city,
      employeeCount: 3,
      entityType: "llc",
      inUnincorporatedArea: false,
    };
    const get = (profile: BusinessProfile, asOf = date) =>
      evaluate(profile, { asOf }).items.find((x) => x.title === title);
    const rule = get(p);
    expect(rule).toMatchObject({
      jurisdiction: "city",
      obligationType: "minimum_wage",
      category: "payment",
      provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
    });
    expect(rule?.description).toContain(rate);
    expect(rule?.description).toContain("January 1, 2027");
    expect(JSON.stringify(rule)).toContain(source);
    expect(localizeText(rule?.description ?? "", es)).toContain(rate);
    expect(localizeText(rule?.description ?? "", es)).not.toBe(rule?.description);
    expect(get(p, "2027-01-01")?.description).toBe(rule?.description);
    expect(get({ ...p, employeeCount: 0 })).toBeUndefined();
    expect(get({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title)).toBe(
      false,
    );
    if (city === "Oakland") {
      expect(rule?.description).toContain("statewide floor");
      expect(rule?.description).toContain("$17.34 per hour");
    }
    if (city === "Sonoma") {
      expect(rule?.description).toContain("$17.97");
    }
    if (city === "Novato") {
      expect(rule?.description).toContain("$17.97");
      expect(rule?.description).toContain("$17.40");
    }
  });
});
