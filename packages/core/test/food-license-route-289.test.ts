import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const application =
  "https://www.siouxlanddistricthealth.org/home/showpublisheddocument/1467/638918127575830000";
const jurisdictions =
  "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";
const state = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments";
const cases = [
  ["Cherokee", "Cherokee"],
  ["Clay", "Spencer"],
  ["Dickinson", "Spirit Lake"],
  ["Emmet", "Estherville"],
  ["Lyon", "Rock Rapids"],
  ["O'Brien", "Primghar"],
  ["Osceola", "Sibley"],
  ["Palo Alto", "Emmetsburg"],
  ["Plymouth", "Le Mars"],
  ["Sioux", "Orange City"],
];
it.each(cases)(
  "routes %s County food-service establishments to Siouxland District Health",
  (county, city) => {
    const asOf = "2026-12-16";
    const profile: BusinessProfile = {
      state: "IA",
      city,
      county,
      inUnincorporatedArea: true,
      entityType: "llc",
      naics: "722511",
      activities: ["food-service"],
    };
    const formed = { ...profile, isFormed: true };
    const result = evaluate(formed, { asOf });
    const item = result.items.find(
      (i) =>
        i.jurisdiction === "county" &&
        i.title.startsWith("Obtain and renew ") &&
        i.title.endsWith("food establishment license"),
    );
    expect(item?.authority).toBe("Siouxland District Health Department");
    expect(item?.url).toEqual([application, jurisdictions, state]);
    const plan = planLaunch(profile, { startDate: asOf });
    expect(plan.steps.find((s) => s.item.id === item?.id)?.item.url).toEqual(item?.url);
    const translated = localize(result, es).items.find((i) => i.id === item?.id);
    expect(translated?.title).toMatch(/^Obtener y renovar/);
    expect(translated?.description).not.toEqual(item?.description);
    expect(translated?.url).toEqual(item?.url);
    expect(localizePlan(plan, es).steps.find((s) => s.item.id === item?.id)?.item.title).toEqual(
      translated?.title,
    );
    expect(
      evaluate({ ...formed, activities: [], naics: "541611" }, { asOf }).items.some((i) => i.id === item?.id),
    ).toBe(false);
    expect(
      buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === item?.id),
    ).toBe(false);
    if (county === "Clay") {
      expect(item?.cost).toMatchObject({ basis: "varies", min: 150, max: 400 });
      expect(item?.penalty).toBeUndefined();
    }
  },
);
