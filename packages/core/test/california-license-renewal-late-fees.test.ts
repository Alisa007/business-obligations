import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-23";
const window = { from: "2027-01-01", to: "2027-12-31" };
const cases = [
  [
    "Bell Gardens",
    "Los Angeles",
    "Check Bell Gardens’ assigned business license renewal cycle",
    ["10%", "30 days", "fraction"],
    "30 días",
    "https://ecode360.com/48050839",
    null,
  ],
  [
    "Calimesa",
    "Riverside",
    "Use Calimesa’s OpenGov renewal process",
    ["six months", "10%", "100%"],
    "seis meses",
    "https://ecode360.com/50354316",
    null,
  ],
  [
    "El Cerrito",
    "Contra Costa",
    "Obtain a El Cerrito business license or tax certificate",
    ["license tax only", "10%", "30%", "50%", "70%", "90%", "100%"],
    "solo sobre el impuesto",
    "https://www.elcerrito.gov/DocumentCenter/View/23602/FY2026_2027_-Business-License-Application_FILLABLE#page=2",
    "2027-07-01",
  ],
  [
    "El Segundo",
    "Los Angeles",
    "Check El Segundo’s business tax registration date",
    ["20%", "100%", "1%", "five days"],
    "cinco días",
    "https://codelibrary.amlegal.com/codes/elsegundoca/latest/elsegundo_ca/0-0-0-1477",
    null,
  ],
  [
    "Healdsburg",
    "Sonoma",
    "Obtain a Healdsburg business license or tax certificate",
    ["10%", "50%", "renewed"],
    "50%",
    "https://ecode360.com/47362951",
    "2027-07-01",
  ],
  [
    "Marina",
    "Monterey",
    "Obtain and renew a Marina business license",
    ["10%", "35%", "50%", "October 1"],
    "septiembre",
    "https://www.cityofmarina.org/m/faq?cat=13,14",
    "2027-07-01",
  ],
  [
    "Maywood",
    "Los Angeles",
    "Obtain a Maywood business license or tax certificate",
    ["20%", "15%", "35%", "without a fixed city location", "before starting"],
    "sin local fijo",
    "https://www.cityofmaywood.com/243/Business-Fee-Schedule",
    "2027-01-01",
  ],
  [
    "Millbrae",
    "San Mateo",
    "Obtain a Millbrae business license or tax certificate",
    ["August 15", "30%", "15%", "1.5%", "tax and penalties"],
    "impuesto y multas",
    "https://ecode360.com/47414095",
    null,
  ],
  [
    "Patterson",
    "Stanislaus",
    "Obtain a Patterson business license or tax certificate",
    ["July", "10%", "August 31", "inactivated"],
    "31 de agosto",
    "https://www.pattersonca.gov/163/Business-Licenses",
    "2027-07-31",
  ],
  [
    "Wheatland",
    "Yuba",
    "Obtain and renew a Wheatland business license",
    ["10%", "100%"],
    "100%",
    "https://ecode360.com/42500567",
    null,
  ],
] as const;
it.each(cases)(
  "reports official bilingual license late fees in %s",
  (city, county, title, facts, spanish, source, due) => {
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
    expect(item?.penalty?.basis).toBe("schedule");
    for (const fact of facts) {
      expect(item?.penalty?.note).toContain(fact);
    }
    expect(item?.url).toContain(source);
    const translated = localize(plan, es).items.find((entry) => entry.id === item?.id);
    expect(translated?.penalty?.note).toContain(spanish);
    expect(translated?.penalty?.note).not.toBe(item?.penalty?.note);
    const events = buildCalendar(p, window).events.filter((event) => event.title === title);
    if (due) {
      expect(item?.nextDue).toBe(due);
      expect(events).toHaveLength(1);
      expect(toICS(events)).toContain(due.replaceAll("-", ""));
    } else {
      expect(item?.nextDue).toBeUndefined();
      expect(events).toHaveLength(0);
    }
    expect(
      evaluate({ ...p, city: "Unincorporated", inUnincorporatedArea: true }, { asOf }).items.some(
        (entry) => entry.title === title,
      ),
    ).toBe(false);
  },
);
