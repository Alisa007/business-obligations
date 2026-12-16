import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const adlm = "ADLM Counties Environmental Public Health";
const lee = "Lee County Health Department";
const cg = "Cerro Gordo County Department of Public Health";
const ial = "Iowa Department of Inspections, Appeals, and Licensing";
const urlAdlm = "https://adlmenv.com/food/";
const urlLee = "https://www.leecountyiowa.gov/pview.aspx?catid=0&id=21109";
const urlCg =
  "https://cghealth.com/wp-content/uploads/2021/11/Food-Establishment-License-Application-Fillable-2019-1.pdf";
const urlIal = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-service-establishments";
const mapping = "https://dial.iowa.gov/licenses/food-establishments-hotels/food-inspection-jurisdictions";

const cases = [
  ["Appanoose", "Centerville", adlm, urlAdlm],
  ["Davis", "Bloomfield", adlm, urlAdlm],
  ["Lucas", "Chariton", adlm, urlAdlm],
  ["Monroe", "Albia", adlm, urlAdlm],
  ["Lee", "Fort Madison", lee, urlLee],
  ["Des Moines", "Burlington", lee, urlLee],
  ["Henry", "Mount Pleasant", lee, urlLee],
  ["Van Buren", "Keosauqua", lee, urlLee],
  ["Cerro Gordo", "Mason City", cg, urlCg],
  ["Butler", "Allison", ial, urlIal],
];

it.each(cases)(
  "routes %s County to the issuer of its food-establishment license",
  (county, city, authority, application) => {
    const profile: BusinessProfile = {
      state: "IA",
      county,
      city,
      entityType: "llc",
      naics: "722511",
      inUnincorporatedArea: true,
      activities: ["food-service"],
    };
    const asOf = "2026-12-16";
    const result = evaluate({ ...profile, isFormed: true }, { asOf });
    const item = result.items.find(
      (item) =>
        item.jurisdiction === "county" &&
        item.title.startsWith("Obtain and renew ") &&
        item.title.endsWith("food establishment license"),
    );
    const id = item?.id;
    expect(item?.authority).toBe(authority);
    expect(item?.url).toEqual([application, mapping]);
    const plan = planLaunch(profile, { startDate: asOf });
    expect(plan.steps.find((step) => step.item.id === id)?.item.url).toEqual(item?.url);
    const localized = localize(result, es).items.find((item) => item.id === id);
    expect(localized?.title).toMatch(/^Obtener y renovar/);
    expect(localized?.url).toEqual(item?.url);
    expect(localizePlan(plan, es).steps.find((step) => step.item.id === id)?.item.title).toBe(
      localized?.title,
    );
    const ordinary = evaluate({ ...profile, isFormed: true, activities: [], naics: "541611" }, { asOf });
    expect(ordinary.items.some((item) => item.id === id)).toBe(false);
    const calendar = buildCalendar({ ...profile, isFormed: true }, { from: asOf, to: "2028-01-01" });
    expect(calendar.events.some((event) => event.itemId === id)).toBe(false);
  },
);
