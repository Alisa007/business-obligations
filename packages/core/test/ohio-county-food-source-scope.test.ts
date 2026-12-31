import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const shared = [
  ["Carroll", "Carrollton", "https://carroll-lhd.org/environmental/food-safety"],
  ["Fayette", "Washington Court House", "https://www.faycohd.org/services/environmental_health.php"],
  ["Highland", "Hillsboro", "https://www.highlandcountyhealth.org/food-safety"],
  ["Jackson", "Jackson", "https://www.jacksoncountyhealthdepartment.net/food-service-licensing"],
  ["Madison", "London", "https://www.co.madison.oh.us/services/public_health/environmental_health/index.php"],
  ["Morgan", "McConnelsville", "https://morganpublichealth.org/food-safety/"],
  ["Noble", "Caldwell", "https://noblecohd.org/food-safety/"],
  ["Vinton", "McArthur", "https://vintonohhealth.org/food-service"],
];

function restaurant(county: string, city: string): BusinessProfile {
  return {
    state: "OH",
    county,
    city,
    entityType: "llc",
    isFormed: true,
    naics: "722511",
    activities: ["food-service"],
  };
}
it.each(shared)("uses %s actual health district without inheriting Adams costs", (county, city, source) => {
  const profile = restaurant(county, city);
  const r = evaluate(profile, { asOf: "2026-12-31" });
  const item = r.items.find((x) => x.title === "Obtain and renew the applicable food establishment license");
  expect(item?.url).toContain(source);
  expect(item?.url?.some((x) => x.includes("adamscountyhealth"))).toBe(false);
  expect(item?.cost.min).toBeUndefined();
  expect(item?.cost.max).toBeUndefined();
  expect(item?.cost.note).toBe("Fees vary by operation category and local health district schedule.");
  expect(item?.penalty).toMatchObject({ basis: "percent", rate: 25 });
  const translated = localize(r, es).items.find((x) => x.id === item?.id);
  expect(translated?.cost.note).toContain("arancel del distrito sanitario local");
  expect(translated?.url).toContain(source);
  const dates = buildCalendar(profile, { from: "2026-12-31", to: "2027-04-01" }).events;
  expect(dates.filter((x) => x.itemId === item?.id).map((x) => x.date)).toEqual(["2027-03-01"]);
  expect(toICS(dates)).toContain("DTSTART;VALUE=DATE:20270301");
  expect(evaluate({ ...profile, activities: [], naics: "541611" }).items.some((x) => x.id === item?.id)).toBe(
    false,
  );
  expect(
    evaluate({ ...profile, state: "IN", county: "Hamilton", city: "Noblesville" }).items.some((x) =>
      x.url?.includes(source),
    ),
  ).toBe(false);
});

const checked = [
  [
    "Athens",
    "Athens",
    "https://www.athenspublichealth.org/divisions/environmental/food_safety.php",
    "Fees vary",
    "Las tarifas varían",
  ],
  [
    "Hancock",
    "Findlay",
    "https://www.hancockph.com/forms-and-permits",
    "2026 fixed commercial $223–$999",
    "Comercial fijo 2026 $223–$999",
  ],
  ["Wayne", "Wooster", "https://wayne-health.org/food-safety", "Fees vary", "Las tarifas varían"],
  [
    "Franklin",
    "Grove City",
    "https://myfcph.org/food-safety/",
    "county webpage says 20%",
    "la página del condado indica 20%",
  ],
  [
    "Delaware",
    "Delaware",
    "https://www.delawarehealth.org/food-safety/",
    "Published plan-review fees",
    "revisión de planos",
  ],
  [
    "Paulding",
    "Paulding",
    "https://www.pauldingcountyhealth.com/environmental-health/food-safety/",
    "$200 for new-facility",
    "$200 por revisión de planos",
  ],
  [
    "Medina",
    "Medina",
    "https://medinahealth.org/wp-content/uploads/Fillable-Temporary-Food-Service-Application-2026.pdf",
    "$80 per event",
    "$80 por evento",
  ],
  [
    "Lorain",
    "Elyria",
    "https://www.loraincountyhealth.com/foodsafety",
    "2025 fees ranged",
    "Las tarifas de 2025",
  ],
  [
    "Fairfield",
    "Lancaster",
    "https://www.fairfieldhealth.org/Fee-Schedule.html",
    "from January 1, 2027, $30–$1,266",
    "desde el 1 de enero de 2027, $30–$1,266",
  ],
];
it.each(checked)(
  "preserves %s actual source, scope, fee distinctions and renewal",
  (county, city, source, content, spanish) => {
    const profile = restaurant(county, city);
    const r = evaluate(profile, { asOf: "2026-12-31" });
    const item = r.items.find((x) => x.title.includes(county + " County food license"));
    expect(item?.url).toContain(source);
    expect(item?.penalty).toMatchObject({ basis: "percent", rate: 25 });
    expect(item?.penalty).not.toHaveProperty("percentPerMonth");
    const translated = localize(r, es).items.find((x) => x.id === item?.id);
    const note = county === "Franklin" ? item?.penalty?.note : item?.cost.note;
    const translation = county === "Franklin" ? translated?.penalty?.note : translated?.cost.note;
    expect(note).toContain(content);
    expect(translation).toContain(spanish);
    if (county === "Hancock") {
      expect(item?.cost).toMatchObject({ min: 21.21, max: 999 });
      expect(item?.url?.some((x) => x.includes("hancockco_in"))).toBe(false);
    } else {
      expect(item?.cost.min).toBeUndefined();
      expect(item?.cost.max).toBeUndefined();
    }
    if (county === "Fairfield") {
      expect(item?.url).toContain(
        "https://www.fairfieldhealth.org/pdf/Resolution-2026-12-2027-Fee-Schedule.pdf",
      );
    }
    if (county === "Lorain") {
      expect(item?.penalty?.note).toContain("mobile/seasonal renew before operation");
    }
    const dates = buildCalendar(profile, { from: "2026-12-31", to: "2027-04-01" }).events;
    expect(dates.filter((x) => x.itemId === item?.id).map((x) => x.date)).toEqual(["2027-03-01"]);
    expect(toICS(dates)).toContain("DTSTART;VALUE=DATE:20270301");
    expect(
      evaluate({ ...profile, activities: [], naics: "541611" }).items.some((x) => x.id === item?.id),
    ).toBe(false);
    expect(
      evaluate({ ...profile, state: "IN", county: "Hamilton", city: "Noblesville" }).items.some(
        (x) => x.id === item?.id,
      ),
    ).toBe(false);
  },
);
