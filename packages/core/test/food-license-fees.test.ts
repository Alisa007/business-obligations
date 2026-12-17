import { buildCalendar, evaluate, localize, localizePlan, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// food-license-fees-307.test.ts
{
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
}

// food-license-fees-308.test.ts
{
  const asOf = "2026-12-16";
  const rows = [
    ["Eaton", "Charlotte", 795, 1328, "barryeatonhealth.org", "county"],
    ["Isabella", "Mount Pleasant", 410, 725, "cmdhd.org", "county"],
    ["Mason", "Ludington", 600, 600, "dhd10.org", "county"],
    ["Clinton", "St. Johns", undefined, undefined, "mmdhd.org", "county"],
    ["Ontonagon", "Ontonagon", 380, 680, "wupdhd.org", "county"],
    ["Shiawassee", "Owosso", 401, 932, "shiawasseechd.net", "county"],
    ["Tuscola", "Caro", 569, 653, "tchd.us", "county"],
    ["Kalamazoo", "Kalamazoo", 640, 640, "kalcounty.gov", "county"],
    ["Macomb", "Sterling Heights", 437, 763, "macombgov.org", "county"],
    ["Wayne", "Detroit", 498, 663, "detroitmi.gov", "city"],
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
    "shows %s %s standard fixed restaurant fees from the actual licensor",
    (county, city, min, max, source, jurisdiction) => {
      for (const p of [profile(county, city), { ...profile(county, city), activities: ["food-service"] }]) {
        const formed = { ...p, isFormed: true };
        const result = evaluate(formed, { asOf });
        const items = result.items.filter(permit);
        expect(items).toHaveLength(1);
        const i = items[0]!;
        expect(i.jurisdiction).toBe(jurisdiction);
        expect(i.url?.[1]).toContain(source);
        expect(i.cost).toMatchObject(
          min === undefined
            ? { basis: "varies", currency: "USD" }
            : min === max
              ? { basis: "flat", currency: "USD", amount: min }
              : { basis: "varies", currency: "USD", min, max },
        );
        if (min === undefined) {
          expect(i.cost).not.toHaveProperty("min");
        }
        const step = planLaunch(p, { startDate: asOf }).steps.find((x) => permit(x.item));
        expect(step?.item.cost).toEqual(i.cost);
        expect(localize(result, es).items.find((x) => x.id === i.id)?.cost.note).toContain("fines de lucro");
        expect(
          localizePlan(planLaunch(p, { startDate: asOf }), es).steps.find((x) => x.item.id === step?.item.id)
            ?.item.url,
        ).toEqual(i.url);
        expect(
          buildCalendar(formed, { from: asOf, to: "2028-01-01" }).events.some((e) => e.itemId === i.id),
        ).toBe(false);
      }
    },
  );
  it("does not carry explicitly expiring 2026 amounts into 2027", () => {
    for (const p of [profile("Shiawassee", "Owosso"), profile("Macomb", "Sterling Heights")]) {
      const actual = evaluate(
        { ...p, isFormed: true, activities: ["food-service"] },
        { asOf: "2027-01-01" },
      ).items.find(permit);
      expect(actual?.cost).toMatchObject({ basis: "varies" });
      expect(actual?.cost).not.toHaveProperty("min");
    }
  });
  it("does not route unincorporated or mismatched locations to Detroit’s fee schedule", () => {
    for (const p of [
      { ...profile("Wayne", "Detroit"), inUnincorporatedArea: true },
      profile("Oakland", "Detroit"),
      profile("Wayne", "Dearborn"),
    ]) {
      expect(
        evaluate(p, { asOf })
          .items.find(permit)
          ?.url?.some((u) => u.includes("/2026-2027-fee-schedule")),
      ).toBeFalsy();
    }
  });
}

// food-license-fees-310.test.ts
{
  const asOf = "2026-12-16";
  const rows = [
    ["Leelanau", "Empire", "bldhd.org", 385, 730],
    ["Charlevoix", "Charlevoix", "nwhealth.org", 675, 675],
    ["Otsego", "Gaylord", "nwhealth.org", 720, 720],
    ["Delta", "Escanaba", "phdm.org", 287, 727],
    ["Menominee", "Menominee", "phdm.org", 287, 727],
    ["Cass", "Dowagiac", "vbcassdhd.org", 460, 460],
    ["Iosco", "Tawas City", "dhd2.org", null, null],
    ["Ogemaw", "West Branch", "dhd2.org", null, null],
    ["Cheboygan", "Cheboygan", "dhd4.org", 600, 600],
    ["Alpena", "Alpena", "dhd4.org", 600, 600],
    ["Mackinac", "St. Ignace", "lmasdhd.org", null, null],
    ["Luce", "Newberry", "lmasdhd.org", null, null],
    ["Houghton", "Houghton", "wupdhd.org", 380, 680],
    ["Sanilac", "Sandusky", "revize.com", null, null],
  ] as const;
  const permit = (i: { title: string }) =>
    /^Obtain (?:and renew )?.*food (?:service |establishment )?(?:license|licence|establishment \/ health permit)/i.test(
      i.title,
    );
  it.each(rows)(
    "routes %s fixed restaurants to verified local licensing",
    (county, city, source, min, max) => {
      const base: BusinessProfile = { state: "MI", county, city, entityType: "llc", naics: "722511" };
      for (const activities of [undefined, ["food-service"]]) {
        const p = { ...base, activities, isFormed: true };
        const result = evaluate(p, { asOf });
        const items = result.items.filter(permit);
        expect(items).toHaveLength(1);
        const item = items[0]!;
        expect(item.url?.some((url) => url.includes(source))).toBe(true);
        expect(item.jurisdiction).toBe("county");
        if (min === null) {
          expect(item.cost).toMatchObject({ basis: "varies" });
          expect(item.cost).not.toHaveProperty("min");
        } else if (min === max) {
          expect(item.cost).toMatchObject({ basis: "flat", amount: min });
        } else {
          expect(item.cost).toMatchObject({ basis: "varies", min, max });
        }
        expect(planLaunch(base, { startDate: asOf }).steps.find((s) => permit(s.item))?.item.cost).toEqual(
          item.cost,
        );
        expect(
          buildCalendar(p, { from: asOf, to: "2027-05-02" }).events.some((e) => e.itemId === item.id),
        ).toBe(false);
        if (item.deadline === "Annual licenses expire April 30.") {
          expect(item.recurrence).toBeUndefined();
          expect(localize(result, es).items.find((i) => i.id === item.id)?.deadline).toContain("30 de abril");
        }
        if (county === "Sanilac") {
          expect(item.cost.note).toMatch(/\$773 new license; \$654 renewal/);
        }
      }
    },
  );
  it("replaces the unsupported fixed license anniversary without inventing a calendar entry", () => {
    const item = evaluate(
      {
        state: "MI",
        county: "Iosco",
        city: "Tawas City",
        entityType: "llc",
        naics: "722511",
        isFormed: true,
      },
      { asOf },
    ).items.find(permit);
    expect(item?.deadline).toBe("Annual licenses expire April 30.");
    expect(item?.recurrence).toBeUndefined();
  });
}
