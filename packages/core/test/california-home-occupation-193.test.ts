import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const date = "2026-12-13";
const rows = [
  [
    "Alameda",
    "Alameda",
    "Get Alameda’s Home Occupation Permit before applying for the business license",
    "https://www.alamedaca.gov/Departments/Planning-Building-and-Transportation/Planning-Division",
  ],
  [
    "El Cerrito",
    "Contra Costa",
    "Submit El Cerrito’s Home Occupation Permit with the business license application",
    "https://www.elcerrito.gov/151/Business-Licenses",
  ],
  [
    "San Mateo",
    "San Mateo",
    "Obtain San Mateo’s Home Occupation Certificate",
    "https://law.cityofsanmateo.org/us/ca/cities/san-mateo/code/27.16.040",
  ],
  [
    "Walnut Creek",
    "Contra Costa",
    "Apply for Walnut Creek’s Home Occupation Permit for a qualifying home business",
    "https://www.walnutcreekca.gov/government/community-development-department/permits/home-occupations",
  ],
  [
    "Walnut Creek",
    "Contra Costa",
    "Check Walnut Creek’s city zoning approval for a cottage food business",
    "https://www.walnutcreekca.gov/government/community-development-department/permits/home-occupations/food-based-home-occupations",
  ],
  [
    "Livermore",
    "Alameda",
    "Apply for Livermore’s Home Occupation Permit for a covered home business",
    "https://www.livermoreca.gov/departments/community-development/planning-faqs",
  ],
  [
    "Milpitas",
    "Santa Clara",
    "Use Milpitas’s home-business application and Planning review",
    "https://www.milpitas.gov/243/Apply",
  ],
  [
    "Salinas",
    "Monterey",
    "Get Salinas’s Home Occupation Permit approval before applying for the license",
    "https://www.salinas.gov/Business/Business-Licenses-and-Home-Based-Business-Permits",
  ],
  [
    "Richmond",
    "Contra Costa",
    "Obtain Richmond’s Certificate of Home Occupation Authorization",
    "https://www.ci.richmond.ca.us/186/Forms-and-Resources",
  ],
  [
    "Antioch",
    "Contra Costa",
    "Complete Antioch’s Home Occupation Use Permit affidavits",
    "https://www.antiochca.gov/DocumentCenter/View/340/Home-Based-Business-License-Application-PDF",
  ],
] as const;

const walnutCommercial = "Apply for Walnut Creek’s Home Occupation Permit for a qualifying home business";
const walnutFood = "Check Walnut Creek’s city zoning approval for a cottage food business";
const alamedaCommercial = "Obtain Alameda zoning clearance for your business location";

describe("California city home-business pathways (batch 193)", () => {
  it.each(rows)(
    "shows %s home instructions for a covered home-business profile (%s, %s)",
    (city, county, title, source) => {
      const p: BusinessProfile = {
        state: "CA",
        city,
        county,
        entityType: "llc",
        homeBased: true,
        activities: title === walnutFood ? ["cottage-food"] : [],
      };
      const items = (p: BusinessProfile) => evaluate(p, { asOf: date }).items;
      const item = items(p).find((x) => x.title === title);
      expect(item).toMatchObject({
        kind: "prompt",
        jurisdiction: "city",
        frequency: "once",
        obligationType: "home_occupation",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= date) },
      });
      expect(item?.ruleId).toBe("local.seeded-city");
      expect(JSON.stringify(item)).toContain(source);
      expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
      expect(planLaunch(p, { startDate: date }).steps.some(({ item }) => item.title === title)).toBe(true);
      expect(items({ ...p, homeBased: false }).some((i) => i.title === title)).toBe(false);
      expect(items({ ...p, inUnincorporatedArea: true }).some((i) => i.title === title)).toBe(false);
      expect(buildCalendar(p, { from: date, to: "2028-01-01" }).events.some((e) => e.title === title)).toBe(
        false,
      );
    },
  );
  it("uses Alameda's residential pathway instead of the general zoning prompt for home businesses", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Alameda",
      county: "Alameda",
      entityType: "llc",
      homeBased: true,
    };
    expect(evaluate(p, { asOf: date }).items.some((i) => i.title === alamedaCommercial)).toBe(false);
    expect(
      evaluate({ ...p, homeBased: false }, { asOf: date }).items.some((i) => i.title === alamedaCommercial),
    ).toBe(true);
  });
  it("shows Walnut Creek's employee/customer condition without asserting it applies to every cottage food operator", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Walnut Creek",
      county: "Contra Costa",
      entityType: "llc",
      homeBased: true,
    };
    const ordinary = evaluate(p, { asOf: date }).items;
    const food = evaluate({ ...p, activities: ["cottage-food"] }, { asOf: date }).items;
    expect(ordinary.find((i) => i.title === walnutCommercial)?.description).toContain(
      "work remotely as an employee",
    );
    expect(ordinary.some((i) => i.title === walnutFood)).toBe(false);
    expect(food.some((i) => i.title === walnutCommercial)).toBe(false);
    expect(food.find((i) => i.title === walnutFood)?.description).toMatch(
      /when no employees or customers.*Conditional Use Permit.*when they do/,
    );
  });
});
