import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-31";
const window = { from: "2027-01-01", to: "2027-12-31" };
const cases = [
  [
    "American Canyon",
    "Napa",
    "Obtain a American Canyon business license or tax certificate",
    ["Charitable organizations", "Wait for approval"],
    "organizaciones benéficas",
    "https://www.americancanyon.gov/Work/Business-Services/Business-Licenses",
    ["$25", "$4"],
  ],
  [
    "Farmersville",
    "Tulare",
    "Check the Farmersville business license rules",
    ["HdL", "different options"],
    "titulares",
    "https://www.cityoffarmersville-ca.gov/153/Business-Licenses",
    ["$125", "$40", "$45"],
  ],
  [
    "Newman",
    "Stanislaus",
    "Obtain a Newman business license or tax certificate",
    ["home occupation", "no customer visits"],
    "sin visitas de clientes",
    "https://cityofnewman.gov/departments/finance-department/business-license/",
    ["$79", "$54", "$75", "$25", "$29", "$24"],
  ],
  [
    "Oakdale",
    "Stanislaus",
    "Obtain a Oakdale business license or tax certificate",
    ["commercial landlords", "ten or more units", "gross receipts"],
    "diez o más unidades",
    "https://www.oakdalegov.com/business-licenses",
    [],
  ],
  [
    "St. Helena",
    "Napa",
    "Obtain a St. Helena business license or tax certificate",
    ["Planning", "four weeks", "$300"],
    "cuatro semanas",
    "https://www.cityofsthelena.gov/161/Business-Licenses",
    [],
  ],
  [
    "La Palma",
    "Orange",
    "Obtain a La Palma business license or tax certificate",
    ["OpenGov", "Nonresidential", "occupancy approval", "FOG"],
    "conformidad y ocupación",
    "https://www.lapalmaca.gov/288/Business-Licenses",
    [],
  ],
  [
    "Signal Hill",
    "Los Angeles",
    "Obtain a Signal Hill business license or tax certificate",
    ["zoning and parking", "Home occupations", "$148"],
    "formulario firmado",
    "https://www.cityofsignalhill.org/149/Business-Licenses",
    [],
  ],
  [
    "Sonora",
    "Tuolumne",
    "Obtain a Sonora business license or tax certificate",
    ["renting space inside another", "short events"],
    "alquilan espacio",
    "https://sonoraca.com/business-services/business-license/",
    [],
  ],
  [
    "Stanton",
    "Orange",
    "Obtain a Stanton business license or tax certificate",
    ["each branch", "HdL"],
    "cada sucursal",
    "https://www.stantonca.gov/departments/finance/business_license.php",
    [],
  ],
  [
    "Waterford",
    "Stanislaus",
    "Check the Waterford business license rules",
    ["business start date", "Restaurants", "FOG", "after review"],
    "tras revisar",
    "https://cityofwaterford.org/business/business-licenses/",
    ["$54", "prorated"],
  ],
] as const;
it.each(cases)(
  "reports actionable bilingual initial license requirements in %s",
  (city, county, title, facts, spanish, source, feeFacts) => {
    const p: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
    };
    const plan = evaluate(p, { asOf });
    const item = plan.items.find((entry) => entry.title === title);
    for (const fact of facts) {
      expect(item?.description).toContain(fact);
    }
    expect(item?.url).toContain(source);
    const translated = localize(plan, es).items.find((entry) => entry.id === item?.id);
    expect(translated?.description).toContain(spanish);
    expect(translated?.description).not.toBe(item?.description);
    for (const fact of feeFacts) {
      expect(item?.cost.note).toContain(fact);
      // All numeric currency amounts are kept in the localized note.
      if (fact.startsWith("$")) {
        expect(translated?.cost.note).toContain(fact);
      }
    }
    expect(buildCalendar(p, window).events.some((event) => event.title === title)).toBe(false);
    expect(
      evaluate({ ...p, city: "Unincorporated", inUnincorporatedArea: true }, { asOf }).items.some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
  },
);
