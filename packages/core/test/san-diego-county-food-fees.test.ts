import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const base: BusinessProfile = {
  state: "CA",
  county: "San Diego",
  city: "Carlsbad",
  entityType: "llc",
  isFormed: true,
  inUnincorporatedArea: false,
};
const feeSource = "publications_feeschedule.pdf";
const cottage = "Use San Diego County’s current cottage food application and label procedure";
const mobile = "Check San Diego County mobile food plan review or consultation";
const vendor = "Check San Diego County’s temporary event food permit";
const organizer = "Check the San Diego County temporary food event organizer permit";
const kitchen = "Apply for a San Diego County home kitchen permit";
const restaurant = "Check San Diego County food permit and plans before reopening or remodeling";
const profiles: Record<string, BusinessProfile> = {
  [cottage]: { ...base, activities: ["cottage-food"], homeBased: true },
  [mobile]: { ...base, activities: ["compact-mobile-food"] },
  [vendor]: { ...base, activities: ["food-booth"] },
  [organizer]: { ...base, activities: ["food-event-organizer"] },
  [kitchen]: { ...base, activities: ["mehko"], homeBased: true },
  [restaurant]: { ...base, naics: "722511", foodService: true },
};
const facts = [
  [cottage, "Class A: $231 initially, $92", "Clase A: $231 iniciales y $92", feeSource],
  [cottage, "Class B: $526 initially, $361", "Clase B: $526 iniciales y $361", feeSource],
  [mobile, "$760 full prep", "$760 preparación completa", feeSource],
  [mobile, "25 square feet of display", "25 pies cuadrados de exhibición", "cmfofaqs"],
  [mobile, "support up to two carts", "servir hasta dos carritos", "cmfostorageandcommissary"],
  [vendor, "$251 unpackaged", "$251 para no envasados", feeSource],
  [vendor, "less than 14 days", "a menos de 14 días", feeSource],
  [organizer, "two temporary food vendors", "dos o más vendedores temporales", "tempevents"],
  [kitchen, "$673 initial permit; $335", "$673 iniciales y $335", feeSource],
  [restaurant, "$842 (1–10)", "$842 (1–10)", feeSource],
  [restaurant, "seller’s permit does not transfer", "del vendedor no se transfiere", "changeofownership"],
  [restaurant, "minor remodels $670", "remodelaciones menores $670", "Fees_Plan_Check"],
  [restaurant, "Up to three times", "Hasta tres veces", "128218"],
  [restaurant, "cards last three years", "la tarjeta dura tres años", "foodhandler"],
  [restaurant, "expiration on your permit", "vencimiento del permiso", "How_to_Read_DEHQ_Permit"],
  [mobile, "$293 prepackaged", "$293 unidad envasada", "Fees_Plan_Check"],
  [mobile, "$624 for up to two", "$624 por hasta dos", feeSource],
  [vendor, "$111 annually", "$111 al año", "128244"],
  [vendor, "up to two community-event permits", "hasta dos permisos de eventos comunitarios", "128244"],
  [organizer, "identical event and location only", "solo el mismo evento y lugar", "128244"],
] as const;

it.each(facts)(
  "shows the source-backed San Diego County item %s in both languages",
  (title, english, spanish, source) => {
    const result = evaluate(profiles[title]!, { asOf: "2026-12-18" });
    const item = result.items.find((entry) => entry.title === title);
    const translated = localize(result, es).items.find((entry) => entry.id === item?.id);
    expect([item?.description, item?.cost.note, item?.penalty?.note].join(" ")).toContain(english);
    expect([translated?.description, translated?.cost.note, translated?.penalty?.note].join(" ")).toContain(
      spanish,
    );
    expect([item?.url].flat().some((url) => url?.includes(source))).toBe(true);
    if (title === restaurant) {
      expect(item?.penalty).toMatchObject({ basis: "percent", rate: 300 });
    }
    if (title === vendor) {
      expect(item?.penalty).toMatchObject({ basis: "flat", amount: 204 });
    }
  },
);

it("keeps vendor, organizer and MEHKO pathways separate and does not infer an event calendar date", () => {
  expect(evaluate(profiles[vendor]!).items.some((entry) => entry.title === organizer)).toBe(false);
  expect(evaluate(profiles[cottage]!).items.some((entry) => entry.title === kitchen)).toBe(false);
  expect(
    evaluate({ ...profiles[kitchen]!, county: "Orange", city: "Irvine" }).items.some(
      (entry) => entry.title === kitchen,
    ),
  ).toBe(false);
  expect(
    buildCalendar(profiles[organizer]!, { from: "2027-01-01", to: "2027-12-31" }).events.some(
      (entry) => entry.title === organizer,
    ),
  ).toBe(false);
});
