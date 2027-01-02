import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const asOf = "2026-12-23";
const window = { from: "2027-01-01", to: "2027-12-31" };
const cases = [
  [
    "Norco",
    "Riverside",
    "Pay Norco’s regular annual business license tax by July 31",
    "penalty",
    ["100%", "commencement", "25%", "August 1", "collection costs"],
    "gastos de cobro",
    "https://ecode360.com/48446388",
    "2027-07-31",
    [],
  ],
  [
    "Temple City",
    "Los Angeles",
    "Check Temple City’s business license renewal schedule",
    "penalty",
    ["10%", "thirtieth day", "day after"],
    "día treinta",
    "https://codelibrary.amlegal.com/codes/templecityca/latest/templecity_ca/0-0-0-4409",
    null,
    [],
  ],
  [
    "San Joaquin",
    "Fresno",
    "Renew the City of San Joaquin license for the term on your certificate",
    "penalty",
    ["30 days", "45 days", "10%", "15%", "25%"],
    "45 días",
    "https://codelibrary.amlegal.com/codes/sanjoaquin/latest/sanjoaquin_ca/0-0-0-2584",
    null,
    [],
  ],
  [
    "Tiburon",
    "Marin",
    "Obtain and renew a Tiburon business license",
    "fee",
    ["$14", "building permit", "subcontractors"],
    "subcontratistas",
    "https://www.townoftiburon.gov/599/Business-Licenses",
    null,
    [],
  ],
  [
    "Avenal",
    "Kings",
    "Obtain and renew an Avenal business license",
    "fee",
    ["$55", "$29", "$30", "$4,000"],
    "local fijo",
    "https://www.cityofavenal.gov/316/Business-License-Fees",
    null,
    [],
  ],
  [
    "Clearlake",
    "Lake",
    "Obtain and renew a Clearlake business license",
    "fee",
    ["$90", "$10", "$4", "$45"],
    "empleado adicional",
    "https://www.clearlake.ca.us/DocumentCenter/View/2984/Fee-Schedule-2026-2027#page=3",
    "2027-09-30",
    [["10%", "50%"]],
  ],
  [
    "Portola",
    "Plumas",
    "Obtain a Portola business license or tax certificate",
    "fee",
    ["$64", "$244", "$4", "$10"],
    "empleado afiliado",
    "https://cityofportola.specialdistrict.org/files/cddae6e96/business_license_fees.pdf",
    null,
    [["twice"]],
  ],
  [
    "Corning",
    "Tehama",
    "Obtain and renew a Corning business license",
    "fee",
    ["$60", "$4", "example"],
    "ejemplo",
    "https://storage.googleapis.com/proudcity/corningca/2021/03/7efe1cf2-10-2024-city-of-corning-business-license-application-fillable.pdf#page=2",
    null,
    [],
  ],
  [
    "Isleton",
    "Sacramento",
    "Apply for the Isleton business operation tax certificate",
    "fee",
    ["$1 per $1,000", "February 22", "March 22", "30 days"],
    "22 de febrero",
    "https://www.cityofisleton.com/files/7248c9779/ANNUAL-BUSINESS-OPERATION-TAX-FEE-PART-2-FILLABLE-2025.pdf",
    null,
    [["25%", "monthly interest"]],
  ],
  [
    "Mammoth Lakes",
    "Mono",
    "Obtain a Mammoth Lakes Business Tax Certificate",
    "fee",
    ["$75", "$4", "$5,000", "flat rate"],
    "tarifa fija",
    "https://www.townofmammothlakes.ca.gov/DocumentCenter/View/5610/BTC-Application-2026?bidId=",
    "2027-01-02",
    [],
  ],
] as const;
it.each(cases)(
  "reports official bilingual license cost information in %s",
  (city, county, title, field, facts, spanish, source, due, extra) => {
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
    const value = field === "fee" ? item?.cost : item?.penalty;
    for (const fact of facts) {
      expect(value?.note).toContain(fact);
    }
    expect(item?.url).toContain(source);
    const translated = localize(plan, es).items.find((entry) => entry.id === item?.id);
    const translatedValue = field === "fee" ? translated?.cost : translated?.penalty;
    expect(translatedValue?.note).toContain(spanish);
    expect(translatedValue?.note).not.toBe(value?.note);
    for (const list of extra) {
      for (const fact of list) {
        expect(item?.penalty?.note).toContain(fact);
      }
    }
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
