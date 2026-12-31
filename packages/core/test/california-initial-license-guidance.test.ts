import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-31";
const window = { from: "2027-01-01", to: "2027-12-31" };
const cases = [
  [
    "South San Francisco",
    "San Mateo",
    "Check the South San Francisco business license rules",
    ["HdL", "0.18%", "permit valuation"],
    "0.18%",
    "https://www.ssfca.gov/Departments/Finance/Business-License-Information",
  ],
  [
    "La Habra",
    "Orange",
    "Check the La Habra business license rules",
    ["before leasing", "conditional use permit"],
    "uso condicional",
    "https://www.lahabraca.gov/364/Doing-Business-in-La-Habra",
  ],
  [
    "Ceres",
    "Stanislaus",
    "Check the Ceres business license rules",
    ["outside Ceres", "home occupation"],
    "fuera de Ceres",
    "https://www.ceres.gov/159/Business-Licenses",
  ],
  [
    "Cerritos",
    "Los Angeles",
    "Check the Cerritos business license rules",
    ["businesslicense.cerritos.gov", "contractor", "supporting documents"],
    "contratista",
    "https://www.cerritos.gov/business-development/business-licenses/",
  ],
  [
    "Campbell",
    "Santa Clara",
    "Check the Campbell business license rules",
    ["additional questionnaire", "out-of-town"],
    "cuestionario adicional",
    "https://www.campbellca.gov/152/Business-Licenses",
  ],
  [
    "Tustin",
    "Orange",
    "Obtain a Tustin business license or tax certificate",
    ["based elsewhere", "zoning questionnaire", "home occupation"],
    "cuestionario de zonificación",
    "https://www.tustinca.org/310/Business-Licenses",
  ],
  [
    "Morgan Hill",
    "Santa Clara",
    "Obtain a Morgan Hill business license or tax certificate",
    ["application review fee", "zoning permit fee"],
    "revisión de la solicitud",
    "https://www.morganhill.ca.gov/577/Business-Licenses",
  ],
  [
    "Villa Park",
    "Orange",
    "Check the Villa Park business license rules",
    ["NPDES/SB 205", "after approval and payment"],
    "NPDES/SB 205",
    "https://villapark.org/Villa-Park/Businesses/Business-License",
  ],
  [
    "San Ramon",
    "Contra Costa",
    "Obtain a San Ramon business license or tax certificate",
    ["before signing", "home occupation permit"],
    "permiso de ocupación doméstica",
    "https://www.sanramon.ca.gov/cms/One.aspx?pageId=14162437&portalId=10826130",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "Obtain a Cupertino business license or tax certificate",
    ["only online", "unless exempt"],
    "solo por internet",
    "https://www.cupertino.gov/BLUserGuide",
  ],
] as const;
it.each(cases)(
  "reports actionable bilingual initial license requirements in %s",
  (city, county, title, facts, spanish, source) => {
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
    expect(buildCalendar(p, window).events.some((event) => event.title === title)).toBe(false);
    expect(
      evaluate({ ...p, city: "Unincorporated", inUnincorporatedArea: true }, { asOf }).items.some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
  },
);

it("uses Villa Park's published initial license total", () => {
  const plan = evaluate(
    {
      state: "CA",
      county: "Orange",
      city: "Villa Park",
      entityType: "llc",
      isFormed: true,
      inUnincorporatedArea: false,
    },
    { asOf },
  );
  const item = plan.items.find((entry) => entry.title === "Check the Villa Park business license rules");
  expect(item?.cost.amount).toBe(107);
});
