import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-sidewalk-vending-audit-131.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    ["Pasadena", "Los Angeles", "Obtain a Pasadena sidewalk vending permit", "Pasadena Public Health"],
    [
      "Long Beach",
      "Los Angeles",
      "Get a Long Beach sidewalk vendor business license and permit",
      "renews with payment",
    ],
    [
      "South Pasadena",
      "Los Angeles",
      "Obtain a South Pasadena sidewalk vending permit",
      "Los Angeles County mobile food permit",
    ],
    ["Laguna Woods", "Orange", "Obtain and renew a Laguna Woods sidewalk vending permit", "60 calendar days"],
    [
      "Laguna Niguel",
      "Orange",
      "Obtain and renew a Laguna Niguel sidewalk vending permit",
      "no general business license",
    ],
    [
      "San Diego",
      "San Diego",
      "Obtain a San Diego sidewalk vending permit and vendor ID",
      "not a 30-day advance filing deadline",
    ],
    [
      "Palmdale",
      "Los Angeles",
      "Obtain a Palmdale special business permit for sidewalk vending",
      "at least 30 days before",
    ],
    ["Norco", "Riverside", "Obtain a Norco sidewalk vending permit", "up to one year"],
    ["Orange", "Orange", "Obtain a City of Orange sidewalk vending permit", "an earlier date"],
  ] as const;
  const countyTitle = "Register sidewalk vending in unincorporated Los Angeles County";
  const cityLosAngeles = "Obtain a Los Angeles sidewalk and park vending permit";
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 131)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(item(p, countyTitle)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });

    it("routes LA County unincorporated vending distinctly from the City of Los Angeles and food permitting", () => {
      const county = profile("East Los Angeles", "Los Angeles", true);
      const city = profile("Los Angeles", "Los Angeles");
      const registration = item(county, countyTitle);
      if (!registration) {
        throw new Error("Missing LA County sidewalk vending registration");
      }
      expect(registration).toMatchObject({ category: "permit", jurisdiction: "county", kind: "prompt" });
      expect(registration.description).toContain("separate county public health approval");
      expect(registration.url[0]).toContain("opportunity.lacounty.gov");
      expect(item(city, cityLosAngeles)).toBeDefined();
      expect(item(city, countyTitle)).toBeUndefined();
      expect(item({ ...county, activities: ["food-truck"] }, countyTitle)).toBeUndefined();
      expect(item(county, cityLosAngeles)).toBeUndefined();
      expect(events(county).some((e) => e.title === countyTitle)).toBe(false);
      translated(countyTitle, registration.description);
    });
  });
}

// california-sidewalk-vending-audit-132.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    [
      "Lancaster",
      "Los Angeles",
      "Obtain a Lancaster sidewalk vendor business license",
      "one year after issuance",
    ],
    ["National City", "San Diego", "Obtain a National City sidewalk vendor license", "Public Works"],
    [
      "Anaheim",
      "Orange",
      "Obtain an Anaheim sidewalk vendor permit",
      "not the motorized vehicle vending permit",
    ],
    [
      "Glendale",
      "Los Angeles",
      "Obtain a Glendale sidewalk vendor license",
      "through December 31 of its issue year",
    ],
    [
      "Wildomar",
      "Riverside",
      "Obtain and renew a Wildomar sidewalk vending permit",
      "six months after issuance",
    ],
    [
      "Santa Clarita",
      "Los Angeles",
      "Obtain a Santa Clarita sidewalk vendor permit",
      "separate peddler license",
    ],
    [
      "Santa Monica",
      "Los Angeles",
      "Obtain a Santa Monica sidewalk vendor permit",
      "same term as the city business license",
    ],
    [
      "Ventura",
      "Ventura",
      "Obtain and renew a Ventura sidewalk vending business permit",
      "at least 60 days before the June 30 expiration",
    ],
    ["Santa Clara", "Santa Clara", "Obtain a City of Santa Clara sidewalk vendor permit", "LiveScan"],
    [
      "Lake Elsinore",
      "Riverside",
      "Obtain a Lake Elsinore sidewalk vendor license",
      "shorter period specified by the city",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 132)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });
  });
}

// california-sidewalk-vending-audit-133.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    [
      "Oceanside",
      "San Diego",
      "Obtain an Oceanside sidewalk vendor business license",
      "not just the generic business license form",
    ],
    [
      "Carlsbad",
      "San Diego",
      "Check Carlsbad vending equipment permits for sidewalk carts",
      "for each conveyance",
    ],
    [
      "Encinitas",
      "San Diego",
      "Obtain an Encinitas sidewalk vending operations permit",
      "insurance expiration",
    ],
    [
      "Cathedral City",
      "Riverside",
      "Obtain and renew a Cathedral City sidewalk vending permit",
      "one year after issuance",
    ],
    ["Vista", "San Diego", "Obtain Vista sidewalk vendor and cart approvals", "start of July 1"],
    [
      "West Hollywood",
      "Los Angeles",
      "Obtain and renew a West Hollywood sidewalk vendor license",
      "30 calendar days before",
    ],
    [
      "Covina",
      "Los Angeles",
      "Obtain and renew a Covina sidewalk vending permit",
      "Renewal requires a new application",
    ],
    [
      "Redondo Beach",
      "Los Angeles",
      "Obtain a Redondo Beach sidewalk vendor permit",
      "expires with the business license",
    ],
    [
      "Manhattan Beach",
      "Los Angeles",
      "Obtain a Manhattan Beach sidewalk vending permit",
      "annual sidewalk vending permit application",
    ],
    [
      "Arcadia",
      "Los Angeles",
      "Obtain an Arcadia sidewalk vending permit",
      "unless it shows an earlier expiration date",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 133)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });
  });
}

// california-sidewalk-vending-audit-134.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    [
      "Aliso Viejo",
      "Orange",
      "Obtain and renew an Aliso Viejo sidewalk vending permit",
      "unless it lists an earlier date",
    ],
    [
      "Costa Mesa",
      "Orange",
      "Obtain a Costa Mesa sidewalk vendor permit",
      "expires 12 months after issuance",
    ],
    [
      "Fullerton",
      "Orange",
      "Obtain a Fullerton sidewalk vendor certificate of operation",
      "up to 60 days before expiration",
    ],
    [
      "Huntington Beach",
      "Orange",
      "Obtain a Huntington Beach sidewalk vending permit",
      "W-2 employees need their own sidewalk vendor permit",
    ],
    [
      "Newport Beach",
      "Orange",
      "Obtain a Newport Beach sidewalk vending permit",
      "unless you maintain a permanent place of business",
    ],
    [
      "Burbank",
      "Los Angeles",
      "Obtain and renew a Burbank sidewalk vending license",
      "no later than 30 calendar days before expiration",
    ],
    ["Downey", "Los Angeles", "Obtain a Downey sidewalk vending permit", "unless it states an earlier date"],
    [
      "South Gate",
      "Los Angeles",
      "Obtain and renew a South Gate sidewalk vending permit",
      "submit a new application",
    ],
    [
      "Simi Valley",
      "Ventura",
      "Obtain a Simi Valley sidewalk vending permit",
      "different location or route information",
    ],
    ["Moorpark", "Ventura", "Obtain a Moorpark sidewalk vending permit", "can issue a shorter term"],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 134)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });

    it("states the Newport Beach exception on both licenses without inventing a renewal date", () => {
      const p = profile("Newport Beach", "Orange");
      const title = "Obtain and renew a Newport Beach business license";
      const ordinary = item(p, title);
      if (!ordinary) {
        throw new Error("Missing Newport Beach ordinary business license");
      }
      expect(ordinary.description).toContain("unless you maintain a permanent place of business");
      expect(ordinary.url).toContain("https://ecode360.com/50709299");
      expect(localizeText(ordinary.description, es)).toContain("establecimiento permanente");
      expect(events(p).some((x) => x.title === title)).toBe(false);
    });
  });
}

// california-sidewalk-vending-audit-135.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    [
      "Palm Springs",
      "Riverside",
      "Obtain Palm Springs sidewalk vending approvals",
      "private-property vending as a separate land-use permit route",
    ],
    ["Indio", "Riverside", "Obtain and renew an Indio sidewalk vending permit", "12-month anniversary"],
    ["Coachella", "Riverside", "Obtain a Coachella sidewalk vending permit", "city’s renewal application"],
    [
      "Eastvale",
      "Riverside",
      "Obtain an Eastvale sidewalk vending permit",
      "city’s sidewalk vendor permit checklist",
    ],
    [
      "Huntington Park",
      "Los Angeles",
      "Obtain a Huntington Park sidewalk vendor permit",
      "not automatically from the city sidewalk permit",
    ],
    [
      "San Bernardino",
      "San Bernardino",
      "Obtain and renew a City of San Bernardino sidewalk vending permit",
      "unless an earlier date is printed",
    ],
    [
      "Oxnard",
      "Ventura",
      "Check the Oxnard residential sidewalk vendor permit",
      "in an Oxnard residential area",
    ],
    [
      "Thousand Oaks",
      "Ventura",
      "Obtain and renew a Thousand Oaks sidewalk vendor permit",
      "must be submitted by December 1",
    ],
    ["Perris", "Riverside", "Obtain and renew a Perris sidewalk vending license", "when to renew it"],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 135)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });

    it("routes unincorporated Riverside County vending to Transportation, not city or food licensing", () => {
      const title = "Obtain a sidewalk vendor permit in unincorporated Riverside County";
      const unincorporated = profile("Idyllwild", "Riverside", true);
      const incorporated = profile("Indio", "Riverside");
      const permit = item(unincorporated, title);
      if (!permit) {
        throw new Error("Missing Riverside County sidewalk vendor permit");
      }
      expect(permit).toMatchObject({ jurisdiction: "county", category: "permit", kind: "prompt" });
      expect(permit.description).toContain("Business (Stormwater) Registration Certificate");
      expect(permit.description).toContain("separate Riverside County mobile food approval");
      expect(localizeText(permit.description, es)).toContain("aguas pluviales");
      expect(item(incorporated, title)).toBeUndefined();
      expect(item(incorporated, "Obtain and renew an Indio sidewalk vending permit")).toBeDefined();
      expect(item({ ...unincorporated, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item(profile("East Los Angeles", "Los Angeles", true), title)).toBeUndefined();
      expect(events(unincorporated).some((e) => e.title === title)).toBe(false);
    });
  });
}

// california-sidewalk-vending-audit-136.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    [
      "Upland",
      "San Bernardino",
      "Obtain and renew an Upland sidewalk vending permit",
      "12-month anniversary",
    ],
    [
      "Rancho Cucamonga",
      "San Bernardino",
      "Obtain and renew a Rancho Cucamonga sidewalk vending permit",
      "12-month anniversary",
    ],
    ["Ontario", "San Bernardino", "Obtain an Ontario sidewalk vendor permit", "skip the county health step"],
    ["Fontana", "San Bernardino", "Obtain a Fontana sidewalk vending permit", "site plan to Planning"],
    [
      "San Gabriel",
      "Los Angeles",
      "Obtain a San Gabriel sidewalk vending permit",
      "commercial general liability insurance",
    ],
    [
      "Bell Gardens",
      "Los Angeles",
      "Obtain Bell Gardens sidewalk vending and worker permits",
      "for each listed participant",
    ],
    [
      "Victorville",
      "San Bernardino",
      "Apply for a Victorville sidewalk vendor license",
      "mobile vehicle vendor route",
    ],
    [
      "Twentynine Palms",
      "San Bernardino",
      "Obtain a Twentynine Palms sidewalk vending permit",
      "transient seller permit",
    ],
    [
      "Santa Paula",
      "Ventura",
      "Obtain and renew a Santa Paula sidewalk vending permit",
      "at least 14 days before",
    ],
    [
      "Port Hueneme",
      "Ventura",
      "Obtain a Port Hueneme sidewalk vending license",
      "current California law bars local authorities",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 136)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, city: "Sacramento", county: "Sacramento" }, title)).toBeUndefined();
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });
  });
}

// california-sidewalk-vending-audit-137.test.ts
{
  const asOf = "2026-12-12";
  const profile = (city: string, county: string, inUnincorporatedArea = false): BusinessProfile => ({
    city,
    county,
    state: "CA",
    entityType: "llc",
    naics: "541611",
    activities: ["sidewalk-vending"],
    inUnincorporatedArea,
  });
  const cities = [
    [
      "Vallejo",
      "Solano",
      "Obtain and renew a Vallejo sidewalk vending permit",
      "annual permit and a city-issued badge",
    ],
    [
      "Bellflower",
      "Los Angeles",
      "Obtain and renew a Bellflower sidewalk vending permit",
      "12 months after issuance",
    ],
    [
      "Turlock",
      "Stanislaus",
      "Obtain and renew a Turlock sidewalk vending permit",
      "renewal at least 30 days before",
    ],
    [
      "Manteca",
      "San Joaquin",
      "Obtain a Manteca sidewalk vending permit",
      "additional Recreation Department approval",
    ],
    [
      "Merced",
      "Merced",
      "Obtain a City of Merced sidewalk vendor permit",
      "rather than the motor-vehicle vending rules",
    ],
    [
      "Lincoln",
      "Placer",
      "Obtain a Lincoln sidewalk vending permit",
      "both an initial sidewalk vending permit fee and a renewal fee",
    ],
    [
      "Modesto",
      "Stanislaus",
      "Obtain and renew a Modesto sidewalk vending permit",
      "not a substitute for the sidewalk permit",
    ],
    [
      "Rocklin",
      "Placer",
      "Obtain and renew a Rocklin sidewalk vending permit",
      "renewal at least 30 days before",
    ],
    [
      "Artesia",
      "Los Angeles",
      "Obtain and renew an Artesia sidewalk vending permit",
      "unless an earlier date is printed",
    ],
    [
      "Santa Rosa",
      "Sonoma",
      "Check Santa Rosa public-property food cart approvals",
      "separate exemption instructions",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 137)", () => {
    it.each(cities)("uses the dedicated %s sidewalk vendor route", (city, county, title, detail) => {
      const p = profile(city, county);
      const permit = item(p, title);
      if (!permit) {
        throw new Error(`Missing city vending permit for ${city}`);
      }
      expect(permit).toMatchObject({
        category: "permit",
        jurisdiction: "city",
        kind: "prompt",
        provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
      });
      expect(permit.verificationLevel).toBe(
        ["Lincoln", "Santa Rosa"].includes(city) ? "page_only" : "requirement",
      );
      expect(permit.description).toContain(detail);
      expect(permit.due).toBeUndefined();
      expect(permit.url[0]).toMatch(/^https:\/\//);
      translated(title, permit.description);
      expect(item({ ...p, city: "Sacramento", county: "Sacramento" }, title)).toBeUndefined();
      expect(item({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
      expect(item({ ...p, activities: ["food-truck"] }, title)).toBeUndefined();
      expect(item({ ...p, activities: [] }, title)).toBeUndefined();
      expect(events(p).some((e) => e.title === title)).toBe(false);
    });

    it("preserves the Artesia state-law guard and Santa Rosa's food-only distinction", () => {
      const artesia = item(
        profile("Artesia", "Los Angeles"),
        "Obtain and renew an Artesia sidewalk vending permit",
      );
      const santaRosa = item(
        profile("Santa Rosa", "Sonoma"),
        "Check Santa Rosa public-property food cart approvals",
      );
      expect(artesia?.description).toContain("current California law bars");
      expect(santaRosa?.description).toContain("If your sidewalk activity is selling food");
      expect(santaRosa?.description).toContain("does not establish a permit for merchandise-only vendors");
    });
  });
}
