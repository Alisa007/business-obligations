import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
import { describe, expect, it } from "vitest";

// california-sidewalk-vending-audit-138.test.ts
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
    ["Folsom", "Sacramento", "Obtain a Folsom sidewalk vendor permit", "for each sidewalk vendor"],
    [
      "Gilroy",
      "Santa Clara",
      "Obtain and renew a Gilroy sidewalk vending permit",
      "valid registration sticker",
    ],
    [
      "La Puente",
      "Los Angeles",
      "Obtain a La Puente mobile vending permit for sidewalk sales",
      "stationary or roaming sidewalk vendor",
    ],
    [
      "South El Monte",
      "Los Angeles",
      "Obtain and renew a South El Monte sidewalk vending permit",
      "12-month anniversary",
    ],
    [
      "Pico Rivera",
      "Los Angeles",
      "Obtain and renew a Pico Rivera sidewalk vending permit",
      "at least 30 calendar days before expiry",
    ],
    [
      "Hawthorne",
      "Los Angeles",
      "Obtain and renew a Hawthorne sidewalk vending permit",
      "city finance director",
    ],
    [
      "Cudahy",
      "Los Angeles",
      "Obtain a Cudahy sidewalk vending permit",
      "does not replace Cudahy's city permit",
    ],
    ["Maywood", "Los Angeles", "Obtain and renew a Maywood sidewalk vending permit", "12-month anniversary"],
    [
      "Lynwood",
      "Los Angeles",
      "Obtain and renew a Lynwood sidewalk vending permit",
      "renewal form and applicable renewal fee",
    ],
    [
      "El Centro",
      "Imperial",
      "Obtain an El Centro mobile vendor permit for sidewalk sales",
      "select the sidewalk vendor category",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 138)", () => {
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

    it("distinguishes Cudahy city licensing from the county unincorporated registration", () => {
      const title = "Obtain a Cudahy sidewalk vending permit";
      const city = profile("Cudahy", "Los Angeles");
      expect(item(city, title)?.description).toContain("for unincorporated locations");
      expect(item(profile("East Los Angeles", "Los Angeles", true), title)).toBeUndefined();
    });
  });
}

// california-sidewalk-vending-audit-139.test.ts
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
      "Alhambra",
      "Los Angeles",
      "Obtain an Alhambra sidewalk vending business license",
      "sidewalk vending business license",
    ],
    [
      "Cerritos",
      "Los Angeles",
      "Obtain and renew a Cerritos sidewalk vending permit",
      "both are valid for one year",
    ],
    [
      "Glendora",
      "Los Angeles",
      "Obtain a Glendora sidewalk vendor permit",
      "food trucks and other motorized vendors under a different code chapter",
    ],
    [
      "Azusa",
      "Los Angeles",
      "Use Azusa’s sidewalk vending permit process",
      "submit the business license application",
    ],
    ["San Dimas", "Los Angeles", "Obtain a San Dimas sidewalk vending permit", "permit applications chapter"],
    [
      "Claremont",
      "Los Angeles",
      "Obtain a Claremont sidewalk vendor permit",
      "Community Development Department",
    ],
    [
      "Norwalk",
      "Los Angeles",
      "Obtain and renew a Norwalk sidewalk vending permit",
      "qualifying event permit",
    ],
    [
      "Santa Fe Springs",
      "Los Angeles",
      "Obtain a Santa Fe Springs sidewalk vending permit",
      "Business Operation Tax Certificate",
    ],
    [
      "Monterey Park",
      "Los Angeles",
      "Obtain and renew a Monterey Park sidewalk vending permit",
      "to the person, not the cart",
    ],
    [
      "Paramount",
      "Los Angeles",
      "Obtain a Paramount sidewalk vending permit",
      "not its separate motorized mobile food vendor forms",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 139)", () => {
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

    it("keeps the Monterey Park license on the person and the Norwalk renewal tied to issuance", () => {
      const city = (name: string) => profile(name, "Los Angeles");
      expect(
        item(city("Monterey Park"), "Obtain and renew a Monterey Park sidewalk vending permit")?.description,
      ).toContain("to the person, not the cart");
      expect(
        item(city("Norwalk"), "Obtain and renew a Norwalk sidewalk vending permit")?.description,
      ).toContain("anniversary of issuance");
      expect(
        item(city("Norwalk"), "Obtain and renew a Norwalk sidewalk vending permit")?.description,
      ).toContain("Public Works encroachment permit");
      expect(item(city("Paramount"), "Obtain a Paramount sidewalk vending permit")?.description).toContain(
        "at least 30 days before expiry",
      );
    });
  });
}

// california-sidewalk-vending-audit-140.test.ts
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
    ["El Cajon", "San Diego", "Obtain and renew an El Cajon sidewalk vendor license", "12 months"],
    [
      "Imperial Beach",
      "San Diego",
      "Obtain an Imperial Beach sidewalk vendor permit",
      "location or sublocation",
    ],
    ["Poway", "San Diego", "Obtain a Poway sidewalk vendor permit", "permanent place of business"],
    [
      "Coronado",
      "San Diego",
      "Obtain a Coronado Sidewalk Vending Operations permit",
      "special-event vendors",
    ],
    [
      "San Marcos",
      "San Diego",
      "Check the San Marcos right-of-way permit for stationary sidewalk vending",
      "for stationary setups",
    ],
    ["Dublin", "Alameda", "Obtain and renew a Dublin sidewalk vending permit", "Renew annually"],
    ["Signal Hill", "Los Angeles", "Obtain a Signal Hill sidewalk vending permit", "encroachment permit"],
    [
      "Culver City",
      "Los Angeles",
      "Obtain a Culver City sidewalk vending permit",
      "ordinary city business license",
    ],
    [
      "San Bruno",
      "San Mateo",
      "Obtain and renew a San Bruno sidewalk vending permit",
      "unless it shows an earlier expiration date",
    ],
    [
      "Buena Park",
      "Orange",
      "Obtain and renew a Buena Park sidewalk vendor permit",
      "at least 30 calendar days",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 140)", () => {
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

    it("keeps San Marcos stationary and does not make Poway’s regular certificate universal", () => {
      const sanMarcos = item(profile("San Marcos", "San Diego"), cities[4][2]);
      expect(sanMarcos?.description).toContain("not a general permit instruction for roaming vendors");
      const poway = item(profile("Poway", "San Diego"), cities[2][2]);
      expect(poway?.description).toContain("without a separate city business certificate unless");
      const signalHill = item(profile("Signal Hill", "Los Angeles"), cities[6][2]);
      expect(signalHill?.description).toContain("California law bars");
    });
  });
}

// california-sidewalk-vending-audit-141.test.ts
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
      "Garden Grove",
      "Orange",
      "Obtain and renew a Garden Grove sidewalk vending permit",
      "one year after issuance",
    ],
    [
      "Burlingame",
      "San Mateo",
      "Obtain and renew a Burlingame sidewalk vendor permit",
      "12 months after issuance",
    ],
    ["Hemet", "Riverside", "Obtain and renew a Hemet sidewalk vending permit", "six-month permit"],
    ["La Habra", "Orange", "Obtain a La Habra sidewalk vendor permit", "one vending receptacle"],
    [
      "Beaumont",
      "Riverside",
      "Use Beaumont’s sidewalk vending permit and license process",
      "Start with the city business license application",
    ],
    [
      "San Jacinto",
      "Riverside",
      "Obtain and renew a San Jacinto sidewalk vending permit",
      "unless it shows an earlier date",
    ],
    [
      "Placentia",
      "Orange",
      "Obtain and renew a Placentia sidewalk vendor permit",
      "even if someone else with a permit owns the cart",
    ],
    [
      "Adelanto",
      "San Bernardino",
      "Obtain and renew an Adelanto sidewalk vending permit",
      "one vendor at a time",
    ],
    [
      "Stanton",
      "Orange",
      "Obtain and renew a Stanton sidewalk vending permit",
      "if the permit shows an earlier expiry",
    ],
    [
      "San Francisco",
      "San Francisco",
      "Obtain a San Francisco Public Works street vendor permit",
      "nonmotorized vending of merchandise or prepackaged food or drink",
    ],
  ] as const;
  const item = (p: BusinessProfile, title: string) =>
    evaluate(p, { asOf }).items.find((i) => i.title === title);
  const events = (p: BusinessProfile) => buildCalendar(p, { from: "2027-01-01", to: "2027-12-31" }).events;
  const translated = (title: string, desc: string) => {
    expect(localizeText(title, es)).not.toBe(title);
    expect(localizeText(desc, es)).not.toBe(desc);
  };
  describe("California sidewalk vending jurisdiction and renewal rules (batch 141)", () => {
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

    it("keeps the local renewal terms and scope distinct", () => {
      expect(item(profile("Garden Grove", "Orange"), cities[0][2])?.description).toContain(
        "city business license",
      );
      expect(item(profile("Hemet", "Riverside"), cities[2][2])?.description).toContain("six-month permit");
      expect(item(profile("La Habra", "Orange"), cities[3][2])?.description).toContain(
        "permanent place of business",
      );
      expect(item(profile("San Francisco", "San Francisco"), cities[9][2])?.description).toContain(
        "park or Port property",
      );
    });
  });
}
