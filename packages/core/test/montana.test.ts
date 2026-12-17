import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, planLaunch, type BusinessProfile } from "../src";
import { COUNTY_JURISDICTIONS } from "../src/data";

const p = (extra: Partial<BusinessProfile> = {}): BusinessProfile => ({
  entityType: "llc",
  state: "MT",
  city: "Billings",
  county: "Yellowstone",
  ...extra,
});
const inputDate = { asOf: "2026-12-09" };
const found = (extra: Partial<BusinessProfile> = {}) => evaluate(p(extra), inputDate).items;
const calendar = (extra: Partial<BusinessProfile> = {}) =>
  buildCalendar(p(extra), { from: "2027-01-01", to: "2027-12-31" }).events;

describe("Montana local licenses", () => {
  it("shows the Billings opening requirement and does not guess a renewal date", () => {
    const items = found({ homeBased: true });
    expect(items.find((i) => i.title === "Obtain a Billings business license before starting")).toMatchObject(
      {
        frequency: "once",
      },
    );
    expect(items.find((i) => i.title === "Renew your Billings business license")).toMatchObject({
      frequency: "annual",
      deadline: "At least 30 days before the license expires",
    });
    expect(items.some((i) => i.ruleId === "local.business-license")).toBe(false);
    expect(calendar().some((i) => i.title.includes("Billings business license"))).toBe(false);
    expect(
      planLaunch(p(), { startDate: "2026-12-09" }).steps.some(
        (s) => s.item.title === "Obtain a Billings business license before starting",
      ),
    ).toBe(true);
  });

  it("uses the Billings building department and a conditional occupancy check", () => {
    const items = found();
    const item = items.find(
      (i) => i.title === "Check whether your Billings premises need a new certificate of occupancy",
    );
    expect(item?.kind).toBe("prompt");
    expect(item?.url).toContain("https://www.billingsmt.gov/132/Certificate-of-Occupancy");
    expect(items.some((i) => i.ruleId === "local.certificate-of-occupancy")).toBe(false);
    expect(found({ homeBased: true }).some((i) => i.title.includes("your Billings premises"))).toBe(false);
  });

  it("uses the Missoula category guide without assigning everyone the same renewal date", () => {
    const items = found({ city: "Missoula", county: "Missoula" });
    const item = items.find((i) => i.title === "Check and renew the applicable Missoula business license");
    expect(item?.kind).toBe("prompt");
    expect(item?.url).toContain("https://www.missoula.gov/3288/Business-Licensing");
    expect(item?.description).toContain("more than $6,000");
    expect(item?.description).toContain("May 31");
    expect(item?.nextDue).toBeUndefined();
    expect(items.some((i) => i.ruleId === "local.business-license")).toBe(false);
  });

  it("adds the Great Falls commercial renewal on December 31, not for a home business", () => {
    const great = { city: "Great Falls", county: "Cascade" };
    expect(
      calendar(great).find((e) => e.title === "Renew your Great Falls commercial business license")?.date,
    ).toBe("2027-12-31");
    expect(
      calendar({ ...great, homeBased: true }).some((e) =>
        e.title.includes("Great Falls commercial business"),
      ),
    ).toBe(false);
    expect(
      found({ ...great, homeBased: true }).find(
        (i) => i.title === "Obtain a Great Falls home occupation certificate",
      ),
    ).toMatchObject({ category: "permit" });
  });

  it("routes Bozeman licenses to the city and uses the actual renewal notice", () => {
    const bozeman = { city: "Bozeman", county: "Gallatin" };
    expect(
      found(bozeman).find((i) => i.title === "Obtain the applicable Bozeman business license"),
    ).toMatchObject({ authority: "City of Bozeman Planning Division", frequency: "once" });
    expect(
      found(bozeman).find((i) => i.title === "Renew your Bozeman business license")?.nextDue,
    ).toBeUndefined();
    expect(found(bozeman).some((i) => i.ruleId === "local.business-license")).toBe(false);
  });
});

describe("Montana retail food licenses", () => {
  const food = { activities: ["food-service"] };
  it("does not send Blaine or other non-Beaverhead counties to a Beaverhead authority or form", () => {
    for (const c of COUNTY_JURISDICTIONS.filter((x) => x.state === "MT" && x.county !== "Beaverhead")) {
      for (const item of c.items.filter((x) => x.id.endsWith(".food-license"))) {
        expect(item.authority).not.toContain("Beaverhead");
        expect(
          item.url?.every((u) => {
            const host = new URL(u).hostname;
            return !(host === "beaverheadcountymt.gov" || host.endsWith(".beaverheadcountymt.gov"));
          }),
        ).toBe(true);
      }
    }
    expect(
      found({ county: "Blaine", city: "Chinook", ...food }).find((i) => i.ruleId === "local.seeded-county")
        ?.url,
    ).toContain("https://dphhs.mt.gov/publichealth/EHFS/CountyTribalHealthDepts");
  });

  it("uses December 31 and RiverStone Health for a permanent Yellowstone retail food operator", () => {
    expect(
      calendar(food).find((e) => e.title === "Obtain and renew a Yellowstone County food license")?.date,
    ).toBe("2027-12-31");
    expect(found(food).find((i) => i.ruleId === "local.seeded-county")?.authority).toContain(
      "RiverStone Health",
    );
    expect(calendar().some((e) => e.title.includes("Yellowstone County food license"))).toBe(false);
  });

  it("uses the statutory annual license fee and conditional late fee, not temporary event fees", () => {
    for (const [city, county] of [
      ["Billings", "Yellowstone"],
      ["Missoula", "Missoula"],
      ["Dillon", "Beaverhead"],
    ]) {
      const item = found({ city, county, ...food }).find((i) => i.ruleId === "local.seeded-county");
      expect(item?.cost).toMatchObject({ min: 150, max: 275 });
      expect(item?.penalty).toMatchObject({ amount: 25 });
    }
  });
});

describe("Montana state returns", () => {
  it("distinguishes the annual MW-3 and employer payment schedules without putting a Sunday on the calendar", () => {
    const extra = { employeeCount: 2 };
    expect(found(extra).find((i) => i.formId === "MW-3")).toMatchObject({
      deadline: "January 31, or the next business day if it falls on a weekend",
      frequency: "annual",
    });
    expect(found(extra).find((i) => i.formId === "MW-3")?.description).toContain(
      "15th of the following month",
    );
    expect(found().some((i) => i.formId === "MW-3")).toBe(false);
    expect(calendar(extra).some((i) => i.title.includes("Montana wage withholding reconciliation"))).toBe(
      false,
    );
  });

  it("adds Montana lodging registration and four quarter-ends only for in-state lodging operators", () => {
    const host = { activities: ["short-term-rental"] };
    const needle = "File and pay Montana lodging sales and use taxes";
    expect(
      found(host).find((i) => i.title === "Register for a Montana lodging seller permit")?.frequency,
    ).toBe("once");
    expect(
      calendar(host)
        .filter((e) => e.title === needle)
        .map((e) => e.date),
    ).toEqual(["2027-01-31", "2027-04-30", "2027-07-31", "2027-10-31"]);
    expect(found({ naics: "721110" }).some((i) => i.title === needle)).toBe(true);
    expect(found({ naics: "722511" }).some((i) => i.title === needle)).toBe(false);
    const remote = { ...host, state: "WY", city: "Cheyenne", county: "Laramie" };
    expect(
      found({ ...remote, multistate: [{ state: "MT", employeeCount: 1 }] }).some((i) => i.title === needle),
    ).toBe(false);
    expect(
      found({ ...remote, multistate: [{ state: "MT", hasProperty: true }] }).some((i) => i.title === needle),
    ).toBe(true);
  });
});
