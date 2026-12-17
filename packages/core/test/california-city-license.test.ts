import { buildCalendar, evaluate, type BusinessProfile } from "../src";
import { findCity } from "../src/data";
import { describe, expect, it } from "vitest";

// california-city-license-audit-31.test.ts
{
  const fixtures = [
    ["Avalon", "Los Angeles"],
    ["Colfax", "Placer"],
    ["Corcoran", "Kings"],
    ["Kerman", "Fresno"],
    ["Marysville", "Yuba"],
    ["Mount Shasta", "Siskiyou"],
    ["South El Monte", "Los Angeles"],
    ["Vernon", "Los Angeles"],
    ["Winters", "Yolo"],
    ["Yountville", "Napa"],
  ] as const;
  const p = (city: string, county: string): BusinessProfile => ({
    state: "CA",
    entityType: "llc",
    city,
    county,
  });
  const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-11" }).items;
  describe("California city licensing audit", () => {
    it.each(fixtures)(
      "uses the verified city license instead of the generic prompt in %s",
      (city, county) => {
        expect(findCity("CA", city, county)?.status).toBe("rules");
        const items = plan(p(city, county));
        const lic = items.filter(
          (i) =>
            i.ruleId === "local.seeded-city" &&
            i.obligationType === "business_license" &&
            i.kind !== "prompt",
        );
        expect(lic).toHaveLength(1);
        expect(lic[0]?.kind).not.toBe("prompt");
        const updated = [
          "Avalon",
          "Corcoran",
          "Marysville",
          "Mount Shasta",
          "Winters",
          "Yountville",
        ].includes(city);
        expect((lic[0]?.provenance.checkedOn ?? "") >= (updated ? "2026-12-11" : "2026-12-10")).toBe(true);
        expect(items.some((i) => i.ruleId === "local.business-license" && i.jurisdiction === "city")).toBe(
          false,
        );
        expect(
          plan({ ...p(city, county), inUnincorporatedArea: true }).some(
            (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
          ),
        ).toBe(false);
      },
    );

    it("does not invent a Winters expiration date from the calendar year", () => {
      expect(
        buildCalendar(p("Winters", "Yolo"), { from: "2027-01-01", to: "2027-12-31" }).events.some((e) =>
          e.title.includes("Winters business license"),
        ),
      ).toBe(false);
    });
  });
}

// california-city-license-audit-32.test.ts
{
  const fixtures = [
    ["Cudahy", "Los Angeles"],
    ["Ferndale", "Humboldt"],
    ["Grand Terrace", "San Bernardino"],
    ["Gridley", "Butte"],
    ["Holtville", "Imperial"],
    ["Ione", "Amador"],
    ["Lomita", "Los Angeles"],
    ["Rio Dell", "Humboldt"],
    ["Sand City", "Monterey"],
    ["Yreka", "Siskiyou"],
  ] as const;
  const p = (city: string, county: string): BusinessProfile => ({
    state: "CA",
    entityType: "llc",
    city,
    county,
  });
  const plan = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-11" }).items;
  describe("Additional California city license requirements", () => {
    it.each(fixtures)(
      "uses the verified city license instead of the generic prompt in %s",
      (city, county) => {
        expect(findCity("CA", city, county)?.status).toBe("rules");
        const items = plan(p(city, county));
        const lic = items.filter(
          (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
        );
        expect(lic).toHaveLength(1);
        expect(lic[0]?.kind).not.toBe("prompt");
        expect(
          (lic[0]?.provenance.checkedOn ?? "") >=
            (["Gridley", "Yreka"].includes(city) ? "2026-12-11" : "2026-12-10"),
        ).toBe(true);
        expect(items.some((i) => i.ruleId === "local.business-license" && i.jurisdiction === "city")).toBe(
          false,
        );
        expect(
          plan({ ...p(city, county), inUnincorporatedArea: true }).some(
            (i) => i.ruleId === "local.seeded-city" && i.obligationType === "business_license",
          ),
        ).toBe(false);
      },
    );

    it("retains Cudahy zoning clearance and Yreka license applicability", () => {
      const c = plan(p("Cudahy", "Los Angeles")).find((i) => i.obligationType === "business_license");
      const y = plan(p("Yreka", "Siskiyou")).find((i) => i.obligationType === "business_license");
      expect(c?.description).toContain("must first obtain the city's zoning clearance");
      expect(y?.description).toContain("business is based elsewhere");
    });

    it("does not turn Grand Terrace's current renewal announcement into recurring calendar dates", () => {
      const city = p("Grand Terrace", "San Bernardino");
      const item = plan(city).find((i) => i.obligationType === "business_license");
      expect(item?.description).toContain("January 31, 2027");
      expect(
        buildCalendar(city, { from: "2027-01-01", to: "2029-12-31" }).events.some((event) =>
          event.title.includes("Grand Terrace business license"),
        ),
      ).toBe(false);
    });
  });
}

// california-city-license-audit-33.test.ts
{
  const cases = [
    ["Biggs", "Butte"],
    ["Fowler", "Fresno"],
    ["Huron", "Fresno"],
    ["Isleton", "Sacramento"],
    ["Lindsay", "Tulare"],
    ["Live Oak", "Sutter"],
    ["Mammoth Lakes", "Mono"],
    ["Mendota", "Fresno"],
    ["San Pablo", "Contra Costa"],
    ["San Juan Bautista", "San Benito"],
  ] as const;
  const profile = (city: string, county: string): BusinessProfile => ({
    state: "CA",
    entityType: "llc",
    city,
    county,
  });
  const evaluateAt = (p: BusinessProfile) => evaluate(p, { asOf: "2026-12-11" }).items;
  const cityLicenses = (p: BusinessProfile) =>
    evaluateAt(p).filter(
      (item) => item.jurisdiction === "city" && item.obligationType === "business_license",
    );
  describe("Source-confirmed California municipal license routes", () => {
    it.each(cases)("replaces the generic %s prompt with one initial city license", (city, county) => {
      expect(findCity("CA", city, county)?.status).toBe("rules");
      const p = profile(city, county);
      const licenses = cityLicenses(p).filter((item) => item.kind !== "prompt");
      expect(licenses).toHaveLength(1);
      expect(licenses[0]).toMatchObject({
        ruleId: "local.seeded-city",
        provenance: {
          checkedOn: expect.toSatisfy(
            (on: string) =>
              on >=
              (["Fowler", "Live Oak", "Mammoth Lakes", "Mendota", "San Pablo"].includes(city)
                ? "2026-12-11"
                : "2026-12-10"),
          ),
        },
      });
      expect(licenses[0]?.kind).not.toBe("prompt");
      expect(cityLicenses({ ...p, inUnincorporatedArea: true })).toHaveLength(0);
    });

    it("separates physical-site approval in Fowler from the license itself", () => {
      expect(cityLicenses(profile("Fowler", "Fresno"))[0]?.description).toContain(
        "Planning and Building approvals",
      );
    });

    it("keeps the Isleton building record's original evidence date", () => {
      const row = findCity("CA", "Isleton", "Sacramento");
      expect(row?.items.find((item) => item.obligationType === "building_permit")?.checkedOn).toBe(
        "2026-12-04",
      );
    });

    it("distinguishes the San Juan Bautista renewal application from the later bill", () => {
      const p = profile("San Juan Bautista", "San Benito");
      const line = cityLicenses(p)[0];
      expect(line?.description).toContain("submit the renewal application by June 1");
      expect(line?.description).toContain("sends a separate bill");
      expect(
        buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (e) => e.title === line?.title,
        ),
      ).toBe(false);
    });
  });
}

// california-city-license-audit-34.test.ts
{
  const places = [
    ["Alturas", "Modoc"],
    ["Amador City", "Amador"],
    ["Del Rey Oaks", "Monterey"],
    ["Fort Jones", "Siskiyou"],
    ["Los Altos Hills", "Santa Clara"],
    ["Maricopa", "Kern"],
    ["Parlier", "Fresno"],
    ["Portola Valley", "San Mateo"],
    ["Windsor", "Sonoma"],
  ] as const;
  const profile = (city: string, county: string): BusinessProfile => ({
    state: "CA",
    entityType: "llc",
    city,
    county,
  });
  const cityLicenses = (p: BusinessProfile) =>
    evaluate(p, { asOf: "2026-12-11" }).items.filter(
      (item) => item.jurisdiction === "city" && item.obligationType === "business_license",
    );
  describe("California city licenses and renewals", () => {
    it.each(places)("uses the verified license route in %s, not a generic prompt", (city, county) => {
      const p = profile(city, county);
      const licenses = cityLicenses(p).filter((item) => item.category === "license");
      expect(licenses).toHaveLength(1);
      expect(licenses[0]).toMatchObject({
        ruleId: "local.seeded-city",
        provenance: {
          checkedOn: expect.toSatisfy(
            (on: string) => on >= (city === "Los Altos Hills" ? "2026-12-11" : "2026-12-10"),
          ),
        },
      });
      expect(licenses[0]?.kind).not.toBe("prompt");
      expect(cityLicenses({ ...p, inUnincorporatedArea: true })).toHaveLength(0);
    });

    it("distinguishes a Fort Jones application and no-license determination from the license tax", () => {
      const [item] = cityLicenses(profile("Fort Jones", "Siskiyou"));
      expect(item?.description).toContain("before engaging in business");
      expect(item?.description).toContain("does not need a license");
    });

    it("keeps the separate permit evidence dates for Los Altos Hills and Solvang", () => {
      for (const [city, county] of [
        ["Los Altos Hills", "Santa Clara"],
        ["Solvang", "Santa Barbara"],
      ] as const) {
        const row = findCity("CA", city, county);
        expect(row?.items.find((item) => item.obligationType === "building_permit")?.checkedOn).toBe(
          "2026-12-04",
        );
      }
    });

    it("reminds Solvang licensees before the calendar year ends, not on the issue anniversary", () => {
      const p = profile("Solvang", "Santa Barbara");
      const [item] = cityLicenses(p);
      expect(item?.description).toContain("payment date on the city renewal notice");
      const events = buildCalendar(p, { from: "2027-01-01", to: "2028-12-31" }).events.filter(
        (event) => event.title === item?.title,
      );
      expect(events.map((event) => event.date)).toEqual(["2027-12-31", "2028-12-31"]);
    });
  });
}

// california-city-license-audit-36.test.ts
{
  const cases = [
    ["Hillsborough", "San Mateo"],
    ["La Habra Heights", "Los Angeles"],
    ["Livingston", "Merced"],
    ["Palos Verdes Estates", "Los Angeles"],
    ["Rolling Hills Estates", "Los Angeles"],
    ["San Joaquin", "Fresno"],
    ["Tiburon", "Marin"],
  ] as const;
  const p = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
    state: "CA",
    city,
    county,
    inUnincorporatedArea,
    entityType: "llc",
  });
  const plan = (profile: BusinessProfile) => evaluate(profile, { asOf: "2026-12-11" }).items;
  const seeded = (profile: BusinessProfile) =>
    plan(profile).find((it) => it.ruleId === "local.seeded-city" && it.obligationType === "business_license");
  const generic = (profile: BusinessProfile) =>
    plan(profile).find((it) => it.ruleId === "local.business-license");
  describe("California city licensing boundaries and renewal windows", () => {
    it.each(cases)("shows one verified city license route for %s", (city, county) => {
      const cityProfile = p(city, county);
      expect(seeded(cityProfile)).toMatchObject({
        jurisdiction: "city",
        provenance: {
          checkedOn: expect.toSatisfy(
            (on: string) => on >= (city === "Palos Verdes Estates" ? "2026-12-11" : "2026-12-10"),
          ),
        },
      });
      expect(seeded(cityProfile)?.kind).not.toBe("prompt");
      expect(generic(cityProfile)).toBeUndefined();
      expect(seeded(p(city, county, true))).toBeUndefined();
    });

    it("marks Laguna Woods fixed-commercial-site registration as conditional, not universal", () => {
      const profile = p("Laguna Woods", "Orange");
      expect(seeded(profile)).toMatchObject({ kind: "prompt" });
      expect(seeded(profile)?.description).toContain("fixed commercial location");
      expect(seeded(profile)?.description).toContain("annually each September");
      expect(generic(profile)).toBeDefined();
      expect(
        buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (event) => event.title === seeded(profile)?.title,
        ),
      ).toBe(false);
    });

    it("removes the generic Moraga city license check without assuming a county exemption", () => {
      expect(generic(p("Moraga", "Contra Costa", false))).toBeUndefined();
      const outside = p("Moraga", "Contra Costa", true);
      expect(generic(outside)).toBeUndefined();
      expect(
        plan(outside).find(
          (it) => it.ruleId === "local.seeded-county" && it.obligationType === "business_license",
        ),
      ).toMatchObject({
        jurisdiction: "county",
        title: "Obtain the Contra Costa County business license",
      });
    });

    it("does not confuse Nevada County's general-license policy with Nevada City's license", () => {
      expect(generic(p("Nevada City", "Nevada", true))).toBeUndefined();
      expect(seeded(p("Nevada City", "Nevada", false))?.title).toContain("Nevada City business license");
    });

    it("distinguishes expiry from the late-fee cutoff for annual Rolling Hills Estates renewals", () => {
      const item = seeded(p("Rolling Hills Estates", "Los Angeles"));
      expect(item?.description).toContain("December 31 is the expiration date");
      expect(item?.description).toContain("January 31 is the city's cutoff");
    });

    it("does not mistake the Livingston delinquency date for the ordinary annual payment date", () => {
      const item = seeded(p("Livingston", "Merced"));
      expect(item?.description).toContain("July 1 is the payment due date");
      expect(item?.description).toContain("delinquent after July 15");
    });
  });
}

// california-city-license-audit-37.test.ts
{
  const cases = [
    ["Clayton", "Contra Costa"],
    ["Dorris", "Siskiyou"],
    ["Loyalton", "Sierra"],
    ["Nevada City", "Nevada"],
    ["Orland", "Glenn"],
    ["Seaside", "Monterey"],
    ["Tulelake", "Siskiyou"],
    ["Wasco", "Kern"],
    ["Wheatland", "Yuba"],
    ["Wildomar", "Riverside"],
  ] as const;
  const p = (city: string, county: string, inUnincorporatedArea?: boolean): BusinessProfile => ({
    state: "CA",
    city,
    county,
    inUnincorporatedArea,
    entityType: "llc",
  });
  const plan = (profile: BusinessProfile) => evaluate(profile, { asOf: "2026-12-11" }).items;
  const lic = (profile: BusinessProfile) =>
    plan(profile).find((it) => it.ruleId === "local.seeded-city" && it.obligationType === "business_license");
  describe("California city business-license obligations and renewals", () => {
    it.each(cases)("uses a verified local rule for %s", (city, county) => {
      const profile = p(city, county);
      expect(lic(profile)).toMatchObject({
        jurisdiction: "city",
        provenance: {
          checkedOn: expect.toSatisfy(
            (on: string) => on >= (["Orland", "Wheatland"].includes(city) ? "2026-12-11" : "2026-12-10"),
          ),
        },
      });
      expect(lic(profile)?.kind).not.toBe("prompt");
      expect(
        plan(profile).some((it) => it.ruleId === "local.business-license" && it.jurisdiction === "city"),
      ).toBe(false);
      expect(lic(p(city, county, true))).toBeUndefined();
    });

    it("checks site approvals before Wasco and Wheatland issue a license", () => {
      expect(lic(p("Wasco", "Kern"))?.description).toContain("Planning and Occupancy sign-off");
      expect(lic(p("Wheatland", "Yuba"))?.description).toContain("zoning compliance");
    });

    it("distinguishes ordinary Seaside renewal filing from payment without assuming a specialty date", () => {
      const profile = p("Seaside", "Monterey");
      const item = lic(profile);
      expect(item?.description).toContain("Renew by July 31");
      expect(item?.description).toContain("August 31 or 30 days after the tax statement, whichever is later");
      expect(item?.description).toContain("The city notice lists August 30");
      expect(
        buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some(
          (event) => event.title === item?.title,
        ),
      ).toBe(false);
    });

    it("recognizes Nevada City's distinct license periods without inventing a date", () => {
      const item = lic(p("Nevada City", "Nevada"));
      expect(item?.description).toContain("one-year and three-year");
      expect(item?.description).toContain("first day of the new license period");
      expect(item?.nextDue).toBeUndefined();
    });
  });
}
