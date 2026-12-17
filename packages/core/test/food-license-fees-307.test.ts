import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-16";
const rows = [
  [
    "Berrien",
    "St. Joseph",
    "Berrien County Health Department",
    510,
    610,
    "https://www.berriencountymi.gov/768/Restaurants",
    "https://www.berriencountymi.gov/DocumentCenter/View/23485/2026-Environmental-Health-Fee-Schedule-PDF",
  ],
  [
    "Grand Traverse",
    "Traverse City",
    "Grand Traverse County Health Department",
    450,
    650,
    "https://www.gtcountymi.gov/1627/Food-Safety",
    "https://www.gtcountymi.gov/DocumentCenter/View/24533/2026-Food-Service-Fee-Schedule",
  ],
  [
    "Lenawee",
    "Adrian",
    "Lenawee County Health Department",
    423,
    533,
    "https://www.lenawee.mi.us/192/Food-Service",
    "https://www.lenawee.mi.us/DocumentCenter/View/1371/Environmental-Health-Fee-Schedule",
  ],
  [
    "Midland",
    "Midland",
    "Midland County Environmental Health",
    355,
    580,
    "https://midlandcountymi.gov/index.php?section=EH-Restaurants",
    "https://midlandcountymi.gov/corecode/uploads/document6/uploaded_pdfs/corecode/2026%20EH%20Fee%20Schedule%20%281%29_1219.pdf",
  ],
  [
    "Monroe",
    "Monroe",
    "Monroe County Health Department",
    383,
    518,
    "https://www.co.monroe.mi.us/456/Restaurant-Owners",
    "https://www.co.monroe.mi.us/DocumentCenter/View/6256/Food-service-Fee-Chart-2025-w-codes",
  ],
  [
    "Muskegon",
    "Muskegon",
    "Muskegon County Public Health",
    605,
    605,
    "https://co.muskegon.mi.us/996/Food-Service-Licensing",
    "https://co.muskegon.mi.us/DocumentCenter/View/3601/Food-Service-Sanitation-Program-Fees-PDF",
  ],
  [
    "Oakland",
    "Troy",
    "Oakland County Health Division",
    371,
    504,
    "https://www.oaklandcountymi.gov/community/health/public-health-services/environmental-health/food-safety",
    "https://www.oaklandcountymi.gov/community/health/public-health-services/environmental-health/food-safety",
  ],
  [
    "Saginaw",
    "Saginaw",
    "Saginaw County Public Health",
    575,
    1085,
    "https://saginawcountypublichealth.gov/programs-services/environmental-health/food-service-sanitation/inspection-licensing-and-or-permits/",
    "https://saginawcountypublichealth.gov/programs-services/environmental-health/fee-schedule",
  ],
  [
    "St. Clair County",
    "Port Huron",
    "St. Clair County Health Department",
    400,
    555,
    "https://stclaircounty.org/PageBuilder/scchd/Offices/760?pageparent=552",
    "https://stclaircounty.org/PageBuilder/scchd/Uploads/005%20EH%20Fee%20Schedule%20.pdf",
  ],
  [
    "Washtenaw",
    "Ann Arbor",
    "Washtenaw County Environmental Health Division",
    504,
    1333,
    "https://www.washtenaw.org/applications-forms-fees",
    "https://content.civicplus.com/api/assets/mi-washtenawcounty/3eeef8cc-6f60-4909-bd94-d75849c75535?cache=1800",
  ],
] as const;
const profile = (county: string, city: string): BusinessProfile => ({
  state: "MI",
  county,
  city,
  entityType: "llc",
  naics: "722511",
});
const permit = (i: { title: string }) =>
  /^(Obtain (and renew )?.*food (?:service |establishment )?licen[cs]e|Obtain food service establishment \/ health permit)$/.test(
    i.title,
  );

it.each(rows)(
  "makes the current fixed-restaurant fee and source available in %s (%s)",
  (county, city, authority, min, max, site, fee) => {
    for (const p of [profile(county, city), { ...profile(county, city), activities: ["food-service"] }]) {
      const formed = { ...p, isFormed: true };
      const result = evaluate(formed, { asOf });
      const matches = result.items.filter(permit);
      expect(matches.map((i) => i.title)).toHaveLength(1);
      const i = matches[0]!;
      expect(i).toMatchObject({ authority, jurisdiction: "county" });
      expect(i.url).toEqual(site === fee ? [site] : [site, fee]);
      expect(i.cost).toMatchObject(
        min === max
          ? { basis: "flat", currency: "USD", amount: min }
          : { basis: "varies", currency: "USD", min, max },
      );
      expect(i.cost.note).toContain("year-round for-profit");
      expect(localize(result, es).items.find((x) => x.id === i.id)?.cost.note).toContain("fines de lucro");
      const start = planLaunch(p, { startDate: asOf });
      const step = start.steps.find((s) => permit(s.item));
      expect(step?.item.cost).toEqual(i.cost);
      expect(step?.item.url).toEqual(i.url);
      expect(
        localizePlan(start, es).steps.find((s) => s.item.id === step?.item.id)?.item.cost.note,
      ).toContain("fines de lucro");
      expect(
        buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === i.id),
      ).toBe(false);
    }
  },
);
it("maintains correct qualification for nonprofits, mobile and retail food", () => {
  const p = profile("Muskegon", "Muskegon");
  const non = evaluate(
    { ...p, entityType: "nonprofit", activities: ["food-service"] },
    { asOf },
  ).items.filter(permit);
  expect(non).toHaveLength(1);
  expect(non[0]?.cost).toEqual({
    basis: "varies",
    currency: "USD",
    note: "See the county's nonprofit fee schedule.",
  });
  for (const q of [
    { ...p, naics: "445110" },
    { ...p, naics: "722330" },
    { ...p, activities: ["food-truck"] },
    { ...p, activities: ["temporary-food-vendor"] },
    { ...p, homeBased: true, activities: ["cottage-food"] },
    { ...p, state: "MN", county: "Ramsey", city: "St. Paul" },
  ] as BusinessProfile[]) {
    expect(
      evaluate(q, { asOf }).items.some((i) => i.cost.amount === 605 && i.url?.includes(rows[5][6])),
    ).toBe(false);
  }
});
it("does not report Monroe's one-time late fee as monthly interest", () => {
  const item = evaluate(
    { ...profile("Monroe", "Monroe"), activities: ["food-service"] },
    { asOf },
  ).items.find(permit);
  expect(item?.penalty).toMatchObject({ basis: "schedule" });
  expect(item?.penalty?.note).toContain("local fee");
  expect(item?.penalty).not.toHaveProperty("percentPerMonth");
});
