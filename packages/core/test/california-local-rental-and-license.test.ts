import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const rows = [
  [
    "Morro Bay",
    "San Luis Obispo",
    "morro-bay-str-pathway-318",
    "Check Morro Bay’s permit category and rules",
    "$50",
    "Verifica el tipo de permiso y sus reglas en Morro Bay",
    "https://morrobayca.gov/1085/Short-Term-Vacation-Rentals",
    "short-term-rental",
  ],
  [
    "Morro Bay",
    "San Luis Obispo",
    "morro-bay-str-renewal",
    "Renew the Morro Bay short-term rental permit",
    "60 days before",
    "Renueve el permiso de alquiler breve de Morro Bay",
    "https://morrobayca.gov/1085/Short-Term-Vacation-Rentals",
    "short-term-rental",
  ],
  [
    "Milpitas",
    "Santa Clara",
    "milpitas-hosted-rental-permit",
    "Register a hosted short-term rental in Milpitas",
    "60 consecutive days",
    "Registre un alquiler breve con anfitrión en Milpitas",
    "https://www.milpitas.gov/507/Short-Term-Rental",
    "short-term-rental",
  ],
  [
    "Milpitas",
    "Santa Clara",
    "milpitas-hosted-rental-renewal",
    "Renew Milpitas short-term rental registration",
    "expires December 31",
    "Renueve el registro de alquiler breve de Milpitas",
    "https://www.milpitas.gov/507/Short-Term-Rental",
    "short-term-rental",
  ],
  [
    "South Lake Tahoe",
    "El Dorado",
    "slt-vhr-permit",
    "Obtain a South Lake Tahoe vacation-home rental permit",
    "before advertising",
    "Obtenga el permiso de alquiler vacacional de South Lake Tahoe",
    "https://www.cityofslt.gov/2510/Vacation-Home-Rentals",
    "short-term-rental",
  ],
  [
    "South Lake Tahoe",
    "El Dorado",
    "slt-vhr-renewal",
    "Renew a South Lake Tahoe vacation-home rental permit",
    "inactive or expired",
    "Renueve el permiso vacacional de South Lake Tahoe",
    "https://www.cityofslt.gov/m/faq?cat=51",
    "short-term-rental",
  ],
  [
    "San Pablo",
    "Contra Costa",
    "san-pablo-rental-brochure",
    "Give San Pablo tenants the program brochure",
    "each rent increase notice",
    "Entregue a los inquilinos el folleto de San Pablo",
    "https://www.sanpabloca.gov/2920/San-Pablo-Rent-Stabilization-Program",
    "residential-rental",
  ],
  [
    "San Pablo",
    "Contra Costa",
    "san-pablo-rental-buyout",
    "Follow San Pablo tenant buyout filing rules",
    "31–60 days",
    "Cumpla las reglas de acuerdos de desocupación de San Pablo",
    "https://www.sanpabloca.gov/2920/San-Pablo-Rent-Stabilization-Program",
    "residential-rental",
  ],
  [
    "Gardena",
    "Los Angeles",
    "gardena-outside-contractor-license",
    "Check Gardena’s license for outside contractors",
    "$75 for Class C or D",
    "Revise la licencia de Gardena para contratistas externos",
    "https://gardenaca.gov/business-license/",
    null,
  ],
  [
    "San Leandro",
    "Alameda",
    "residential-rent-registry",
    "Register covered San Leandro rentals by January 31",
    "$149 per unit",
    null,
    "https://www.sanleandro.org/1670/Frequently-Asked-Questions-FAQs",
    "residential-rental",
  ],
] as const;
const asOf = "2027-01-05";
it.each(rows)(
  "evaluates the official %s rule: %s %s",
  (city, county, _key, title, detail, spanish, source, activity) => {
    const input: BusinessProfile = {
      state: "CA",
      city,
      county,
      entityType: "llc",
      isFormed: true,
      ...(activity ? { activities: [activity] } : { naics: "236220" }),
    };
    const result = evaluate(input, { asOf });
    const item = result.items.find((x) => x.title === title);
    expect(item?.description).toContain(detail);
    expect([item?.url].flat()).toContain(source);
    const localized = localize(result, es).items.find((x) => x.id === item?.id);
    if (spanish) {
      expect(localized?.title).toBe(spanish);
    } else {
      expect(localized?.description).toContain("$149");
    }
    const unrelated = { ...input, activities: [], naics: "541511" };
    expect(evaluate(unrelated, { asOf }).items.some((x) => x.title === title)).toBe(false);
    expect(
      evaluate({ ...input, inUnincorporatedArea: true }, { asOf }).items.some((x) => x.id === item?.id),
    ).toBe(false);
    expect(
      buildCalendar(input, { from: asOf, to: "2027-12-31" }).events.some((x) => x.itemId === item?.id),
    ).toBe(false);
  },
);
