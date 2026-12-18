import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Covina",
        "Los Angeles",
        "Obtain and renew Covina’s annual business license",
        "December 31",
        "license",
        "0101",
      ],
      [
        "Highland",
        "San Bernardino",
        "Renew Highland’s existing business license on January 1",
        "existing businesses",
        "license",
        "0101",
      ],
      [
        "West Covina",
        "Los Angeles",
        "Check West Covina’s calendar-year business license renewal",
        "calendar year",
        "license",
        null,
      ],
      ["Chino", "San Bernardino", "Obtain and renew a Chino business license", "one year", "license", null],
      [
        "Chino Hills",
        "San Bernardino",
        "Check Chino Hills’ one-year business license renewal",
        "one-year",
        "license",
        null,
      ],
      [
        "Glendora",
        "Los Angeles",
        "Check Glendora’s anniversary-month business tax renewal",
        "anniversary month",
        "license",
        null,
      ],
      [
        "Duarte",
        "Los Angeles",
        "Check Duarte’s month-end business license expiration",
        "eleventh month",
        "license",
        null,
      ],
      [
        "Azusa",
        "Los Angeles",
        "Obtain and renew an Azusa business license",
        "anniversary month",
        "license",
        null,
      ],
      [
        "Colton",
        "San Bernardino",
        "Check Colton’s two business license renewal cycles",
        "September 1",
        "license",
        null,
      ],
      [
        "Sacramento",
        "Sacramento",
        "Keep Sacramento’s short-term rental occupancy register",
        "January, April, July and October",
        "str",
        null,
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California business-license renewals and the Sacramento rental register", () => {
      it.each(cases)("uses the verified reporting rule for %s", (city, county, title, detail, scope, day) => {
        const general: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "531110" };
        const p = scope === "str" ? { ...general, activities: ["short-term-rental"] } : general;
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        if (scope === "license") {
          expect(item?.obligationType).toBe("business_license");
          expect(find({ ...general, inUnincorporatedArea: true }, title)).toBeUndefined();
        } else {
          expect(find(general, title)).toBeUndefined();
          expect(find({ ...general, naics: "721110" }, title)).toBeUndefined();
        }
        const dates = buildCalendar(p, { from: "2026-12-20", to: "2027-01-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (day) {
          expect(dates).toEqual(["2027-01-01"]);
        } else {
          expect(item?.kind).toBe("prompt");
          expect(dates).toEqual([]);
        }
      });
    });
  } // california-license-renewals-audit-66.test.ts
  {
    const cases = [
      [
        "South Pasadena",
        "Los Angeles",
        "Renew the South Pasadena business license on the correct cycle",
        "vending machines",
        "prompt",
      ],
      [
        "Monrovia",
        "Los Angeles",
        "Check Monrovia’s in-town and out-of-town license terms",
        "one-month",
        "prompt",
      ],
      [
        "Hesperia",
        "San Bernardino",
        "Renew the Hesperia business license and check lapse rules",
        "less than one year",
        "keep",
      ],
      [
        "Redlands",
        "San Bernardino",
        "Check Redlands’ annual or semiannual license fee dates",
        "July 1",
        "prompt",
      ],
      [
        "La Verne",
        "Los Angeles",
        "Renew La Verne’s ordinary business license tax on January 1",
        "31 days",
        "jan",
      ],
      [
        "San Dimas",
        "Los Angeles",
        "Renew San Dimas’ ordinary business license on its anniversary",
        "anniversary date",
        "anniversary",
      ],
      [
        "Claremont",
        "Los Angeles",
        "Renew Claremont’s business tax certificate before it expires",
        "no general grace period",
        "prompt",
      ],
      [
        "Diamond Bar",
        "Los Angeles",
        "Check Diamond Bar’s business license renewal or fee exemption",
        "still register",
        "prompt",
      ],
      [
        "Montclair",
        "San Bernardino",
        "Obtain and renew a Montclair business license",
        "issue date",
        "anniversary",
      ],
      [
        "Yucaipa",
        "San Bernardino",
        "Check whether Yucaipa’s limited business licensing applies",
        "does not require a general",
        "prompt",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California business license renewal and applicability corrections", () => {
      it.each(cases)("uses the city rule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-01-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "jan") {
          expect(dates).toEqual(["2027-01-01"]);
        } else if (schedule === "anniversary" || schedule === "keep") {
          if (!item?.due) {
            throw new Error("Expected license issue date anchor");
          }
          expect(dates).toEqual([]);
          expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
            "2027-01-09",
          );
        } else {
          expect(item?.kind).toBe("prompt");
          expect(dates).toEqual([]);
        }
        if (city === "Yucaipa") {
          expect(evaluate(profile, { asOf }).items.some((i) => i.ruleId === "local.business-license")).toBe(
            false,
          );
        }
      });
    });
  } // california-license-renewals-audit-67.test.ts
  {
    const cases = [
      [
        "Baldwin Park",
        "Los Angeles",
        "Renew Baldwin Park’s business tax at the start of the anniversary month",
        "first day of the anniversary month",
        "month",
      ],
      [
        "Pico Rivera",
        "Los Angeles",
        "Renew Pico Rivera’s ordinary business license on its anniversary",
        "anniversary date",
        "anniversary",
      ],
      [
        "Monterey Park",
        "Los Angeles",
        "Check Monterey Park’s year-end business license renewal",
        "December",
        "prompt",
      ],
      [
        "Rosemead",
        "Los Angeles",
        "Use the right Rosemead business license or registration form",
        "Business Registration",
        "prompt",
      ],
      [
        "La Puente",
        "Los Angeles",
        "Check La Puente’s quarter-based annual business license term",
        "quarter",
        "prompt",
      ],
      [
        "Bell Gardens",
        "Los Angeles",
        "Check Bell Gardens’ assigned business license renewal cycle",
        "application filing date",
        "prompt",
      ],
      [
        "Alhambra",
        "Los Angeles",
        "Check Alhambra’s business license expiration and renewal payment",
        "first day of the month following expiration",
        "prompt",
      ],
      [
        "San Gabriel",
        "Los Angeles",
        "Renew San Gabriel’s annual business license on January 1",
        "December 31",
        "jan",
      ],
      [
        "Bellflower",
        "Los Angeles",
        "Renew Bellflower’s ordinary business license on its anniversary",
        "30 days",
        "anniversary",
      ],
      [
        "Norwalk",
        "Los Angeles",
        "Check Norwalk’s year-end city business license renewal",
        "December 31",
        "prompt",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California business license renewal and applicability corrections", () => {
      it.each(cases)("uses the city rule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-01-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "jan") {
          expect(dates).toEqual(["2027-01-01"]);
        } else if (schedule === "anniversary" || schedule === "month") {
          if (!item?.due) {
            throw new Error("Expected license issue date anchor");
          }
          expect(dates).toEqual([]);
          expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
            schedule === "month" ? "2027-01-01" : "2027-01-09",
          );
        } else {
          expect(item?.kind).toBe("prompt");
          expect(dates).toEqual([]);
        }
      });
    });
  } // california-license-renewals-audit-68.test.ts
  {
    const cases = [
      [
        "Gardena",
        "Los Angeles",
        "Check Gardena’s flat-fee or gross-revenue renewal cutoff",
        "two different",
        false,
      ],
      [
        "Carson",
        "Los Angeles",
        "Check Carson’s business license renewal month",
        "month your business started",
        false,
      ],
      [
        "Paramount",
        "Los Angeles",
        "Check Paramount’s business license renewal and payment dates",
        "renewal application",
        false,
      ],
      [
        "Culver City",
        "Los Angeles",
        "Check Culver City’s business tax notice and February delinquency cutoff",
        "last day of February",
        false,
      ],
      [
        "El Segundo",
        "Los Angeles",
        "Check El Segundo’s business tax registration date",
        "delinquent February 1",
        false,
      ],
      [
        "Hermosa Beach",
        "Los Angeles",
        "Check Hermosa Beach’s month-end business license expiration",
        "twelfth month",
        false,
      ],
      [
        "Glendale",
        "Los Angeles",
        "Renew Glendale’s business registration before it expires",
        "30 calendar days",
        true,
      ],
      [
        "Burbank",
        "Los Angeles",
        "Use Burbank’s new portal for business tax and license renewals",
        "December 1, 2026",
        true,
      ],
      [
        "Irwindale",
        "Los Angeles",
        "Check Irwindale’s occupancy permit before licensing",
        "before the business license",
        false,
      ],
      [
        "Redondo Beach",
        "Los Angeles",
        "Check Redondo Beach’s annual business license renewal quarter",
        "same quarter",
        false,
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (p: BusinessProfile, title: string) =>
      evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city licensing process and timing", () => {
      it.each(cases)("uses the verified city guidance for %s", (city, county, title, detail, keep) => {
        const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
        const item = find(p, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        if (keep) {
          expect(item?.frequency).toBe("annual");
        } else {
          expect(item?.kind).toBe("prompt");
          expect(
            buildCalendar(p, { from: "2026-12-20", to: "2027-03-01" }).events.some(
              (event) => event.title === title,
            ),
          ).toBe(false);
        }
      });
    });
  } // california-license-renewals-audit-69.test.ts
  {
    const cases = [
      [
        "Moreno Valley",
        "Riverside",
        "Check Moreno Valley’s license term and renewal deadline",
        "day after expiration",
        "prompt",
      ],
      ["Menifee", "Riverside", "Renew a Menifee business license", "Sun City", "12-31"],
      [
        "Canyon Lake",
        "Riverside",
        "Renew Canyon Lake’s business license by December 31",
        "new application",
        "12-31",
      ],
      ["Calimesa", "Riverside", "Use Calimesa’s OpenGov renewal process", "renewal question", "prompt"],
      [
        "Norco",
        "Riverside",
        "Pay Norco’s regular annual business license tax by July 31",
        "June 30",
        "07-31",
      ],
      [
        "Apple Valley",
        "San Bernardino",
        "Renew Apple Valley’s business license on its anniversary",
        "anniversary of its effective date",
        "anniversary",
      ],
      [
        "Perris",
        "Riverside",
        "Renew the Perris business license before it expires",
        "expiration shown",
        "prompt",
      ],
      [
        "San Jacinto",
        "Riverside",
        "Renew San Jacinto’s ordinary annual business license",
        "one calendar year",
        "anniversary",
      ],
      [
        "Lake Elsinore",
        "Riverside",
        "Check Lake Elsinore’s business license renewal and late charges",
        "15th",
        "prompt",
      ],
      [
        "Eastvale",
        "Riverside",
        "Renew Eastvale’s business registration at its month-end expiration",
        "end of the month",
        "prompt",
      ],
    ] as const;
    const asOf = "2026-12-10";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California business license renewal and applicability corrections", () => {
      it.each(cases)("uses the city rule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-07-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "12-31" || schedule === "07-31") {
          expect(dates).toEqual([schedule === "12-31" ? "2026-12-31" : "2027-07-31"]);
        } else if (schedule === "anniversary") {
          if (!item?.due) {
            throw new Error("Expected license issue date anchor");
          }
          expect(dates).toEqual([]);
          expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
            "2027-01-09",
          );
        } else {
          expect(item?.kind).toBe("prompt");
          expect(dates).toEqual([]);
        }
      });
    });
  } // california-license-renewals-audit-70.test.ts
  {
    const cases = [
      [
        "Compton",
        "Los Angeles",
        "Check Compton’s business license tax and renewal dates",
        "day after it expires",
        "prompt",
      ],
      [
        "South Gate",
        "Los Angeles",
        "Check South Gate’s business license tax schedule",
        "contractors and catering vehicles",
        "prompt",
      ],
      [
        "Lynwood",
        "Los Angeles",
        "Check Lynwood’s license renewal and delinquency dates",
        "delinquent February 15",
        "prompt",
      ],
      [
        "Temple City",
        "Los Angeles",
        "Check Temple City’s business license renewal schedule",
        "ordinary annual licenses from January 1",
        "prompt",
      ],
      [
        "Arcadia",
        "Los Angeles",
        "Renew Arcadia’s annual business license at the printed expiration",
        "last day of the twelfth month",
        "prompt",
      ],
      ["Pomona", "Los Angeles", "Hold a Pomona business license", "end of the assigned quarter", "prompt"],
      [
        "Banning",
        "Riverside",
        "Obtain and renew a Banning business license",
        "original opening month",
        "prompt",
      ],
      [
        "Beaumont",
        "Riverside",
        "Obtain a Beaumont business license or tax certificate",
        "license year ends June 30",
        "07-01",
      ],
      [
        "Victorville",
        "San Bernardino",
        "Obtain and renew a Victorville business license",
        "expiration shown on the license",
        "anniversary",
      ],
      [
        "Needles",
        "San Bernardino",
        "Obtain and renew a Needles business license",
        "different renewal forms",
        "07-01",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city license term and renewal process", () => {
      it.each(cases)("uses the city rule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-07-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "07-01") {
          expect(dates).toEqual(["2027-07-01"]);
        } else if (schedule === "anniversary") {
          if (!item?.due) {
            throw new Error("Expected license issue date anchor");
          }
          expect(dates).toEqual([]);
          expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
            "2027-01-09",
          );
        } else {
          expect(item?.kind).toBe("prompt");
          expect(dates).toEqual([]);
        }
      });
    });
  } // california-license-renewals-audit-71.test.ts
  {
    const cases = [
      [
        "Fairfield",
        "Solano",
        "Renew a Fairfield business license",
        "new owner file a new application",
        "01-31",
      ],
      ["Salinas", "Monterey", "Renew Salinas business license", "not the anniversary of issuance", "prompt"],
      [
        "Vallejo",
        "Solano",
        "Obtain and renew a Vallejo business license certificate",
        "affirm charitable status by July 1",
        "prompt",
      ],
      [
        "Santa Cruz",
        "Santa Cruz",
        "Obtain and renew a Santa Cruz business license",
        "twelve months after issuance",
        "anniversary",
      ],
      [
        "San Rafael",
        "Marin",
        "Check San Rafael’s renewal or new-application process",
        "change of ownership or a move",
        "prompt",
      ],
      ["Novato", "Marin", "Obtain and renew a Novato business license", "within 15 days", "01-31"],
      [
        "Watsonville",
        "Santa Cruz",
        "Check Watsonville’s license tax year and application route",
        "fixed annual basis",
        "prompt",
      ],
      [
        "Monterey",
        "Monterey",
        "Obtain and renew a Monterey business license",
        "paperwork by July 15",
        "07-01",
      ],
      ["Benicia", "Solano", "Obtain and renew a Benicia business license", "annual statement", "03-31"],
      [
        "San Clemente",
        "Orange",
        "Obtain and renew a San Clemente business license",
        "one year from the issue date",
        "anniversary",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city license classifications and renewal deadlines", () => {
      it.each(cases)("uses the city rule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = {
          state: "CA",
          city,
          county,
          entityType: "llc",
          naics: "541511",
        };
        const item = find(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          obligationType: "business_license",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(find({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-07-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "07-01" || schedule === "01-31" || schedule === "03-31") {
          expect(dates).toEqual([`2027-${schedule}`]);
        } else if (schedule === "anniversary") {
          if (!item?.due) {
            throw new Error("Expected license issue date anchor");
          }
          expect(dates).toEqual([]);
          expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
            "2027-01-09",
          );
        } else {
          expect(item?.kind).toBe("prompt");
          expect(dates).toEqual([]);
        }
      });
    });
  }
}
