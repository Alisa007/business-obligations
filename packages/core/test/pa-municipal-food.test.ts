import { buildCalendar, evaluate, localize, planLaunch, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { expect, it } from "vitest";

// pa-municipal-food-290.test.ts
{
  const subjects = [
    ["Beaver", "Ambridge"],
    ["Beaver", "Beaver"],
    ["Beaver", "Conway"],
    ["Beaver", "Monaca"],
    ["Carbon", "Bowmanstown"],
    ["Carbon", "Jim Thorpe"],
    ["Carbon", "Lansford"],
    ["Carbon", "Lehighton"],
    ["Carbon", "Palmerton"],
    ["Carbon", "Weatherly"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license/i.test(i.title);
  it.each(subjects)("routes %s County's %s Borough to one city food license", (county, city) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: `${city} Borough`, jurisdiction: "city" });
    expect(item?.url?.[0]).toContain("Local%20Health%20Departments.pdf");
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      `${city} Borough`,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    expect(
      evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items.some(
        (i) => i.authority === "Pennsylvania Department of Agriculture" && food(i),
      ),
    ).toBe(true);
    expect(
      evaluate({ ...p, city: `${city} Borough`, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([`${city} Borough`]);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-291.test.ts
{
  const subjects = [
    ["Butler", "Butler", "Butler City", "Butler Township"],
    ["Crawford", "Titusville", "Titusville City", "Meadville"],
    ["Lebanon", "Cornwall", "Cornwall Borough", "North Cornwall Township"],
    ["Lebanon", "Lebanon", "Lebanon City", "North Lebanon Township"],
    ["Lebanon", "West Lebanon", "West Lebanon Township", "South Lebanon Township"],
    ["Mercer", "Farrell", "Farrell City", "Grove City"],
    ["Mercer", "Hermitage", "Hermitage City", "Greenville"],
    ["Mercer", "Sharon", "Sharon City", "South Pymatuning Township"],
    ["Mercer", "Sharpsville", "Sharpsville Borough", "Clark"],
    ["Warren", "Warren", "Warren City", "Conewango Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license/i.test(i.title);
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.[0]).toContain("Local%20Health%20Departments.pdf");
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    expect(
      evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items.some(
        (i) => i.authority === "Pennsylvania Department of Agriculture" && food(i),
      ),
    ).toBe(true);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.some((i) => i.authority === "Pennsylvania Department of Agriculture")).toBe(true);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-292.test.ts
{
  const subjects = [
    ["Cumberland", "Camp Hill", "Camp Hill Borough", "Hampden Township"],
    ["Cumberland", "East Pennsboro", "East Pennsboro Township", "Wormleysburg Borough"],
    ["Dauphin", "Harrisburg", "Harrisburg City", "Lower Paxton Township"],
    ["Dauphin", "Hummelstown", "Hummelstown Borough", "Derry Township"],
    ["Dauphin", "Lykens", "Lykens Borough", "Lykens Township"],
    ["Dauphin", "Paxtang", "Paxtang Borough", "Penbrook Borough"],
    ["Dauphin", "Susquehanna", "Susquehanna Township", "Middle Paxton Township"],
    ["Lawrence", "New Castle", "New Castle City", "Union Township"],
    ["Washington", "Monongahela", "Monongahela City", "Carroll Township"],
    ["Westmoreland", "Arnold", "Arnold City", "Upper Burrell Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.[0]).toContain("Local%20Health%20Departments.pdf");
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-293.test.ts
{
  const subjects = [
    ["Monroe", "East Stroudsburg", "East Stroudsburg Borough", "Smithfield Township"],
    ["Monroe", "Stroudsburg", "Stroudsburg Borough", "Stroud Township"],
    ["Montour", "Danville", "Danville Borough", "Mahoning Township"],
    ["Venango", "Franklin", "Franklin City", "Sugarcreek Borough"],
    ["Westmoreland", "Greensburg", "Greensburg City", "Hempfield Township"],
    ["Westmoreland", "Lower Burrell", "Lower Burrell City", "Upper Burrell Township"],
    ["Westmoreland", "Monessen", "Monessen City", "Rostraver Township"],
    ["Westmoreland", "New Alexandria", "New Alexandria Borough", "Derry Township"],
    ["Westmoreland", "New Kensington", "New Kensington City", "Allegheny Township"],
    ["Westmoreland", "West Leechburg", "West Leechburg Borough", "Washington Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.[0]).toContain("Local%20Health%20Departments.pdf");
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-294.test.ts
{
  const subjects = [
    ["Elk", "Johnsonburg", "Johnsonburg Borough", "Ridgway Township"],
    ["Elk", "Ridgway", "Ridgway Borough", "Ridgway Township"],
    ["Jefferson", "Brockway", "Brockway Borough", "Washington Township"],
    ["Jefferson", "Brookville", "Brookville Borough", "Pine Creek Township"],
    ["Jefferson", "Snyder", "Snyder Township", "Warsaw Township"],
    ["Northampton", "Bath", "Bath Borough", "East Allen Township"],
    ["Northampton", "Easton", "Easton City", "Palmer Township"],
    ["Northampton", "North Catasauqua", "North Catasauqua Borough", "Allen Township"],
    ["Northampton", "Northampton", "Northampton Borough", "Lehigh Township"],
    ["Northampton", "West Easton", "West Easton Borough", "Lower Saucon Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.some((url) => url.includes("Local%20Health%20Departments.pdf"))).toBe(true);
    if (city === "Easton") {
      expect(item?.url?.[0]).toBe("https://www.easton-pa.com/193/Health-Department");
    }
    if (city === "North Catasauqua") {
      expect(
        evaluate({ ...p, city: "North Catasauqua Boro", isFormed: true }, { asOf }).items.filter(food),
      ).toMatchObject([{ authority }]);
    }
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-295.test.ts
{
  const subjects = [
    ["Lackawanna", "Dunmore", "Dunmore Borough", "Dickson City"],
    ["Lackawanna", "Moosic", "Moosic Borough", "Old Forge Borough"],
    ["Lackawanna", "Scranton", "Scranton City", "Taylor Borough"],
    ["Lackawanna", "Vandling", "Vandling Borough", "Carbondale City"],
    ["Luzerne", "Dupont", "Dupont Borough", "Avoca Borough"],
    ["Luzerne", "Forty Fort", "Forty Fort Borough", "Kingston Borough"],
    ["Luzerne", "Larksville", "Larksville Borough", "Edwardsville Borough"],
    ["Luzerne", "Nanticoke", "Nanticoke City", "Newport Township"],
    ["Luzerne", "Plymouth", "Plymouth Borough", "Plymouth Township"],
    ["Luzerne", "Wilkes-Barre", "Wilkes-Barre City", "Wilkes-Barre Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.some((url) => url.includes("Local%20Health%20Departments.pdf"))).toBe(true);
    if (city === "Scranton") {
      expect(item?.url?.[0]).toBe("https://scrantonpa.gov/code/");
    }
    if (city === "Wilkes-Barre") {
      expect(item?.url?.[0]).toBe("https://www.wilkes-barre.city/238/Health-Department");
      expect(
        evaluate({ ...p, city: "Wilkes Barre City", isFormed: true }, { asOf }).items.filter(food),
      ).toMatchObject([{ authority }]);
    }
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-296.test.ts
{
  const subjects = [
    ["Lancaster", "Columbia", "Columbia Borough", "West Hempfield Township"],
    ["Lancaster", "Lancaster", "Lancaster City", "Lancaster Township"],
    ["Lehigh", "Allentown", "Allentown City", "South Whitehall Township"],
    ["Lehigh", "Catasauqua", "Catasauqua Borough", "Hanover Township"],
    ["Lehigh", "Coopersburg", "Coopersburg Borough", "Upper Saucon Township"],
    ["Lehigh", "Coplay", "Coplay Borough", "Whitehall Township"],
    ["Lehigh", "Emmaus", "Emmaus Borough", "Upper Milford Township"],
    ["Luzerne", "Hanover", "Hanover Township", "Hanover borough"],
    ["Luzerne", "Sugar Notch", "Sugar Notch Borough", "Ashley Borough"],
    ["Lycoming", "Williamsport", "Williamsport City", "Loyalsock Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.some((url) => url.includes("Local%20Health%20Departments.pdf"))).toBe(true);
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-297.test.ts
{
  const subjects = [
    ["McKean", "Bradford", "Bradford City", "Bradford Township"],
    ["McKean", "Kane", "Kane Borough", "Wetmore Township"],
    ["Northumberland", "Northumberland", "Northumberland Borough", "Point Township"],
    ["Northumberland", "Shamokin", "Shamokin City", "Shamokin Township"],
    ["Northumberland", "Sunbury", "Sunbury City", "Upper Augusta Township"],
    ["Schuylkill", "Frackville", "Frackville Borough", "West Mahanoy Township"],
    ["Schuylkill", "Minersville", "Minersville Borough", "Branch Township"],
    ["Schuylkill", "Pottsville", "Pottsville City", "Norwegian Township"],
    ["Schuylkill", "Schuylkill Haven", "Schuylkill Haven Borough", "North Manheim Township"],
    ["Schuylkill", "Shenandoah", "Shenandoah Borough", "East Union Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.some((url) => url.includes("Local%20Health%20Departments.pdf"))).toBe(true);
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}

// pa-municipal-food-298.test.ts
{
  const subjects = [
    ["Berks", "Reading", "Reading City", "West Reading Borough"],
    ["Centre", "State College", "State College Borough", "Bellefonte Borough"],
    ["Fayette", "Ohiopyle", "Ohiopyle Borough", "Stewart Township"],
    ["Fayette", "Uniontown", "Uniontown City", "South Union Township"],
    ["Lehigh", "Fountain Hill", "Fountain Hill Borough", "Salisbury Township"],
    ["Lehigh", "Slatington", "Slatington Borough", "Washington Township"],
    ["Schuylkill", "Coaldale", "Coaldale Borough", "Rush Township"],
    ["Schuylkill", "Mahanoy City", "Mahanoy City Borough", "Mahanoy Township"],
    ["Schuylkill", "Tamaqua", "Tamaqua Borough", "Walker Township"],
    ["Schuylkill", "Tremont", "Tremont Borough", "Tremont Township"],
  ];
  const asOf = "2026-12-16";
  const food = (i: { title: string }) =>
    /food service establishment \/ health permit|retail food facility license|food establishment license/i.test(
      i.title,
    );
  it.each(subjects)("routes %s County's %s to its municipal license", (county, city, authority, neighbor) => {
    const p: BusinessProfile = {
      state: "PA",
      county,
      city,
      inUnincorporatedArea: false,
      naics: "722511",
      entityType: "llc",
      activities: ["food-service"],
    };
    const result = evaluate({ ...p, isFormed: true }, { asOf });
    const items = result.items.filter(food);
    expect(items).toHaveLength(1);
    const item = items[0];
    expect(item).toMatchObject({ authority: authority, jurisdiction: "city" });
    expect(item?.url?.some((url) => url.includes("Local%20Health%20Departments.pdf"))).toBe(true);
    expect(planLaunch(p, { startDate: asOf }).steps.find((s) => s.item.id === item?.id)?.item.authority).toBe(
      authority,
    );
    expect(localize(result, es).items.find((i) => i.id === item?.id)?.title).not.toBe(item?.title);
    expect(
      buildCalendar({ ...p, isFormed: true }, { from: asOf, to: "2028-01-01" }).events.some(
        (e) => e.itemId === item?.id,
      ),
    ).toBe(false);
    const unincorporated = evaluate({ ...p, inUnincorporatedArea: true, isFormed: true }, { asOf }).items;
    expect(unincorporated.some(food)).toBe(true);
    expect(unincorporated.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, city: authority, isFormed: true }, { asOf })
        .items.filter(food)
        .map((i) => i.authority),
    ).toEqual([authority]);
    const neighboringItems = evaluate({ ...p, city: neighbor, isFormed: true }, { asOf }).items.filter(food);
    expect(neighboringItems.length).toBeGreaterThan(0);
    expect(neighboringItems.some((i) => i.id === item?.id)).toBe(false);
    expect(
      evaluate({ ...p, naics: "541611", activities: [], isFormed: true }, { asOf }).items.some(food),
    ).toBe(false);
  });
}
