import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const profile: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "El Cajon",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};

const elCajon = "Obtain and renew the El Cajon business license";
const imperialBeach = "Obtain and renew an Imperial Beach business license";
const encinitas = "Read Encinitas's home occupation regulations";

const facts = [
  ["El Cajon", elCajon, "description", "1099 contractors", "contratistas con formulario 1099"],
  ["El Cajon", elCajon, "fee", "$40 plus $3", "$40 más $3"],
  ["El Cajon", elCajon, "fee", "$70 plus $3", "$70 más $3"],
  ["El Cajon", elCajon, "fee", "year-end rebate", "reembolso al cierre del año"],
  ["Imperial Beach", imperialBeach, "description", "each business or site", "por negocio o local"],
  ["Imperial Beach", imperialBeach, "description", "county fictitious-name statement", "ante el condado"],
  ["Imperial Beach", imperialBeach, "fee", "exempt from the license fee", "exentas de la tarifa"],
  ["Encinitas", encinitas, "description", "residential appearance", "apariencia residencial"],
  ["Encinitas", encinitas, "description", "extra traffic", "tráfico normal"],
  ["Encinitas", encinitas, "description", "off-site goods", "productos elaborados fuera"],
] as const;

it.each(facts)("shows the verified %s rule in English and Spanish", (city, title, field, en, spanish) => {
  const result = evaluate({ ...profile, city, homeBased: true }, { asOf: "2026-12-18" });
  const item = result.items.find((entry) => entry.title === title);
  const translated = localize(result, es).items.find((entry) => entry.id === item?.id);
  expect(field === "fee" ? item?.cost.note : item?.description).toContain(en);
  expect(field === "fee" ? translated?.cost.note : translated?.description).toContain(spanish);
  const sources = [item?.url].flat().join(" ");
  expect(sources).toContain(city === "El Cajon" && field === "description" ? "elcajon.gov" : "ecode360.com");
});

it("preserves the El Cajon renewal date and Encinitas home-only scope", () => {
  const calendar = buildCalendar(profile, { from: "2027-01-01", to: "2027-02-01" });
  expect(calendar.events.find((entry) => entry.title === elCajon)?.date).toBe("2027-01-01");
  expect(toICS(calendar.events)).toContain("20270101");
  expect(
    evaluate({ ...profile, city: "Encinitas", homeBased: false }).items.some(
      (entry) => entry.title === encinitas,
    ),
  ).toBe(false);
});
