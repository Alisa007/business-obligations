import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "San Diego",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const cert = "Obtain and renew San Diego Business Tax Certificate";
const cart = "Obtain a San Diego sidewalk vending permit and vendor ID";
const truck = "Check the San Diego mobile food truck site permit";
const profiles: Record<string, BusinessProfile> = {
  [cert]: base,
  [cart]: { ...base, activities: ["sidewalk-vending"] },
  [truck]: { ...base, activities: ["food-truck"] },
};
const facts = [
  [
    cert,
    "Since November 1, 2026, add $2.82",
    "Desde el 1 de noviembre de 2026, sume $2.82",
    "labor_standards_enforcement_fee",
  ],
  [cert, "1% monthly on unpaid tax and late fees", "1% mensual al impuesto y recargos impagos", "btaxfees"],
  [cert, "$68 (up to 12 employees) or $250", "$68 (hasta 12 empleados) o $250", "btaxfees"],
  [cert, "nonprofits file with exemption proof", "presentan prueba de exención", "btaxexemptions"],
  [cert, "Post it at fixed premises", "Exhiba el certificado", "btaxfaq"],
  [cart, "$38 annually", "$38 al año", "sidewalk-vending/faqs"],
  [cart, "nonmotorized goods vending", "sin vehículo motorizado", "sidewalk-vending"],
  [cart, "not the city permit", "pero sí municipal", "sidewalk-vending/faqs"],
  [truck, "Owner consent is needed", "consentimiento del propietario", "information-bulletins/148"],
  [truck, "expires one year after issue", "vence un año después", "Ch12Art03Division06"],
] as const;
it.each(facts)("shows verified city rules for %s", (title, en, translatedText, source) => {
  const result = evaluate(profiles[title]!, { asOf: "2026-12-18" });
  const item = result.items.find((x) => x.title === title);
  const translated = localize(result, es).items.find((x) => x.id === item?.id);
  expect([item?.description, item?.cost.note, item?.penalty?.note].join(" ")).toContain(en);
  expect([translated?.description, translated?.cost.note, translated?.penalty?.note].join(" ")).toContain(
    translatedText,
  );
  expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
});
it("keeps food trucks separate from sidewalk carts and does not invent a site renewal date", () => {
  const titles = (p: BusinessProfile) => evaluate(p).items.map((item) => item.title);
  expect(titles(profiles[cart]!)).not.toContain(truck);
  expect(titles(profiles[truck]!)).not.toContain(cart);
  expect(titles({ ...profiles[truck]!, city: "Carlsbad" })).not.toContain(truck);
  expect(
    buildCalendar(profiles[truck]!, { from: "2027-01-01", to: "2027-12-31" }).events.some(
      (e) => e.title === truck,
    ),
  ).toBe(false);
});
