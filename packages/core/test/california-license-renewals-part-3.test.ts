import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Brentwood",
        "Contra Costa",
        "Obtain and renew a Brentwood business tax certificate",
        "last day of the following month",
        null,
      ],
      [
        "Oakley",
        "Contra Costa",
        "Obtain and renew an Oakley business license",
        "does not automatically close inactive accounts",
        null,
      ],
      [
        "Dixon",
        "Solano",
        "Obtain and renew a Dixon business license",
        "processing penalty after 60 days",
        null,
      ],
      [
        "Suisun City",
        "Solano",
        "Obtain and renew a Suisun City business license",
        "delinquent at 5 p.m. on January 31",
        "01-01",
      ],
      [
        "Pleasant Hill",
        "Contra Costa",
        "Obtain and renew a Pleasant Hill business license",
        "another annual date",
        null,
      ],
      [
        "Rancho Cordova",
        "Sacramento",
        "Obtain and renew a Rancho Cordova general business license",
        "including fees, by the expiration",
        null,
      ],
      [
        "West Sacramento",
        "Yolo",
        "Obtain and renew a West Sacramento business license",
        "remainder of the calendar quarter",
        null,
      ],
      [
        "Elk Grove",
        "Sacramento",
        "Obtain and renew an Elk Grove business license",
        "complete another background check",
        null,
      ],
      [
        "Citrus Heights",
        "Sacramento",
        "Obtain and renew a Citrus Heights business license",
        "expire one year from issuance",
        null,
      ],
      [
        "Los Altos Hills",
        "Santa Clara",
        "Obtain and renew a Town of Los Altos Hills business license",
        "first business day of January",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city license expiration, renewal and delinquency", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.kind).not.toBe("prompt");
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-84.test.ts
  {
    const cases = [
      [
        "Tracy",
        "San Joaquin",
        "Obtain and renew a Tracy business tax certificate",
        "Some classifications run quarterly",
        null,
      ],
      [
        "Lathrop",
        "San Joaquin",
        "Obtain and renew a Lathrop business license",
        "expire December 31",
        "02-15",
      ],
      [
        "Ripon",
        "San Joaquin",
        "Obtain and renew a Ripon business license",
        "payment is due January 1",
        "01-01",
      ],
      ["Woodland", "Yolo", "Obtain and renew a Woodland business license", "equal to the amount due", null],
      [
        "Davis",
        "Yolo",
        "Obtain and renew a Davis business license",
        "only receipts generated in Davis",
        "01-01",
      ],
      [
        "Escalon",
        "San Joaquin",
        "Obtain and renew an Escalon business license",
        "documents requested on the form",
        "01-01",
      ],
      [
        "Union City",
        "Alameda",
        "Obtain and renew a Union City business license",
        "gross receipts from the prior tax year",
        "anniversary",
      ],
      [
        "Albany",
        "Alameda",
        "Obtain and renew an Albany business license",
        "a license term that starts",
        null,
      ],
      [
        "Orinda",
        "Contra Costa",
        "Obtain and renew an Orinda business registration",
        "exempts family child care homes",
        null,
      ],
      [
        "San Pablo",
        "Contra Costa",
        "Obtain and renew a San Pablo business license",
        "renewal form and payment by the expiration",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city license payment deadlines and renewal applicability", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.kind).not.toBe("prompt");
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (date === "anniversary") {
            const due = item?.due;
            if (!due) {
              throw new Error("missing issue-date basis");
            }
            expect(due).toMatchObject({ from: "license_issued" });
            expect(nextDueDate(due, { asOf, biennial: false, licenseIssuedOn: "2026-03-03" })).toBe(
              "2027-03-03",
            );
          }
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date && date !== "anniversary" ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-85.test.ts
  {
    const cases = [
      [
        "Newark",
        "Alameda",
        "Obtain and renew a Newark business tax certificate",
        "delinquency starts 30 days",
        null,
      ],
      [
        "Anderson",
        "Shasta",
        "Obtain and renew an Anderson business license",
        "complete and sign the notice",
        null,
      ],
      [
        "Placerville",
        "El Dorado",
        "Obtain and renew a Placerville business tax certificate",
        "the seller’s license does not transfer",
        "09-01",
      ],
      [
        "Live Oak",
        "Sutter",
        "Obtain and renew a Live Oak business license",
        "Collector can assign another ending period",
        null,
      ],
      [
        "Williams",
        "Colusa",
        "Obtain and renew a Williams business license",
        "one year from its original issuance or renewal",
        "anniversary",
      ],
      [
        null,
        "Colusa",
        "Obtain and renew the Colusa County business license",
        "license year ends December 31",
        null,
      ],
      [
        null,
        "El Dorado",
        "Obtain and renew the El Dorado County business license",
        "A business sale ends the old license",
        null,
      ],
      [
        null,
        "Mendocino",
        "Obtain and renew a Mendocino County business license",
        "March through February or September through August",
        null,
      ],
      [
        null,
        "San Benito",
        "Obtain and renew the San Benito County business license",
        "annual licenses expire June 30",
        "06-30",
      ],
      [
        null,
        "Solano",
        "Check whether to obtain and renew a Solano County business license",
        "owner questionnaire, declaration and fee",
        null,
      ],
    ] as const;
    const countyCities: Record<string, string> = {
      Colusa: "Colusa",
      "El Dorado": "Placerville",
      Mendocino: "Ukiah",
      "San Benito": "Hollister",
      Solano: "Fairfield",
    };
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find(
        (i) =>
          i.title === title &&
          i.ruleId ===
            (profile.city && !profile.inUnincorporatedArea ? "local.seeded-city" : "local.seeded-county"),
      );
    describe("California city and county license renewals", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = {
            state: "CA",
            ...(city ? { city } : { city: countyCities[county], inUnincorporatedArea: true }),
            county,
            entityType: "llc",
            naics: "541511",
          };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: city ? "city" : "county",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          if (!city && county === "Solano") {
            expect(item?.kind).toBe("prompt");
          } else {
            expect(item?.kind).not.toBe("prompt");
          }
          expect(item?.description).toContain(detail);
          const differentProfile = city
            ? { ...profile, inUnincorporatedArea: true }
            : { ...profile, inUnincorporatedArea: false };
          expect(evaluate(differentProfile, { asOf }).items.some((i) => i.title === title)).toBe(false);
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (date === "anniversary") {
            const due = item?.due;
            if (!due) {
              throw new Error("missing issue-date basis");
            }
            expect(due).toMatchObject({ from: "license_issued" });
            expect(nextDueDate(due, { asOf, biennial: false, licenseIssuedOn: "2026-03-03" })).toBe(
              "2027-03-03",
            );
          }
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date && date !== "anniversary" ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-86.test.ts
  {
    const cases = [
      [
        "Calistoga",
        "Napa",
        "Obtain and renew a Calistoga business license",
        "renewal tax is due January 1",
        "01-01",
      ],
      [
        "Crescent City",
        "Del Norte",
        "Obtain and renew a Crescent City business license",
        "special event vendor licenses expire May 31",
        null,
      ],
      [
        "Oroville",
        "Butte",
        "Obtain and renew an Oroville business license",
        "Semiannual licenses are due January 1 and July 1",
        null,
      ],
      ["Chico", "Butte", "Obtain and renew a Chico business license", "one- or two-year terms", null],
      [
        "Paradise",
        "Butte",
        "Check whether to obtain and renew a Paradise business license",
        "Delivery-only businesses based outside the town are exempt",
        null,
      ],
      [
        "Avenal",
        "Kings",
        "Obtain and renew an Avenal business license",
        "must report gross receipts on renewal",
        null,
      ],
      [
        "Pacifica",
        "San Mateo",
        "Obtain and renew a Pacifica business license",
        "next annual tax is payable November 1",
        "11-01",
      ],
      [
        "Auburn",
        "Placer",
        "Obtain and renew an Auburn business license",
        "payments received by July 31",
        "06-30",
      ],
      [
        "Lemoore",
        "Kings",
        "Obtain and renew a Lemoore business license",
        "annual license tax is payable January 1",
        "01-01",
      ],
      [
        "Grass Valley",
        "Nevada",
        "Obtain and renew a Grass Valley business license",
        "January 31 as the renewal filing deadline",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California municipal tax, license and renewal boundaries", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          if (city === "Paradise") {
            expect(item?.kind).toBe("prompt");
          } else {
            expect(item?.kind).not.toBe("prompt");
          }
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-87.test.ts
  {
    const cases = [
      [
        "Rohnert Park",
        "Sonoma",
        "Obtain and renew a Rohnert Park business tax certificate",
        "Occupancy and Use Certificate",
        null,
      ],
      [
        "Belvedere",
        "Marin",
        "Obtain and renew a Belvedere business license",
        "sends notices by December 15",
        null,
      ],
      [
        "Cloverdale",
        "Sonoma",
        "Obtain and renew a Cloverdale business license",
        "ordinary annual tax payable January 1",
        "01-01",
      ],
      [
        "Gonzales",
        "Monterey",
        "Obtain and renew a Gonzales business license",
        "sets July 20 for ordinary renewal tax",
        "07-20",
      ],
      [
        "Greenfield",
        "Monterey",
        "Obtain and renew a Greenfield business license",
        "Quarterly and monthly classes have different dates",
        null,
      ],
      ["Marina", "Monterey", "Obtain and renew a Marina business license", "tax is due July 1", "07-01"],
      [
        "Soledad",
        "Monterey",
        "Obtain and renew a Soledad business license",
        "renew it and submit it",
        "06-30",
      ],
      [
        "Mill Valley",
        "Marin",
        "Obtain and renew a Mill Valley business license",
        "prorated by the quarter",
        "07-01",
      ],
      [
        "San Anselmo",
        "Marin",
        "Obtain and renew a San Anselmo business license",
        "grace period for receiving payments",
        "01-01",
      ],
      [
        "Westmorland",
        "Imperial",
        "Check and apply for a Westmorland business license",
        "separate section for subcontractors",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California local license forms and filing schedules", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          if (city === "Westmorland") {
            expect(item?.kind).toBe("prompt");
          } else {
            expect(item?.kind).not.toBe("prompt");
          }
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-88.test.ts
  {
    const cases = [
      [
        "Atascadero",
        "San Luis Obispo",
        "Obtain and renew an Atascadero business tax certificate",
        "first day of business after expiry",
        null,
      ],
      [
        "San Luis Obispo",
        "San Luis Obispo",
        "Obtain and renew a City of San Luis Obispo business license",
        "ordinary license renews July 1",
        "07-01",
      ],
      [
        "Lompoc",
        "Santa Barbara",
        "Obtain and renew a Lompoc business tax certificate",
        "Annual tax is due July 1",
        "07-01",
      ],
      [
        "Santa Barbara",
        "Santa Barbara",
        "Obtain and renew a Santa Barbara business tax certificate",
        "expire December 31",
        null,
      ],
      [
        "Goleta",
        "Santa Barbara",
        "Obtain and renew a Goleta business license",
        "including some six-month licenses",
        null,
      ],
      [
        "Morro Bay",
        "San Luis Obispo",
        "Check and renew a Morro Bay business tax certificate",
        "first day of the month after",
        null,
      ],
      [
        "Pismo Beach",
        "San Luis Obispo",
        "Obtain and renew a Pismo Beach business tax certificate",
        "first-year payment is due on the first day",
        "10-01",
      ],
      [
        "Guadalupe",
        "Santa Barbara",
        "Obtain and renew a Guadalupe business license",
        "minimum of half the annual fee",
        "07-01",
      ],
      [
        "Santa Maria",
        "Santa Barbara",
        "Obtain and renew a Santa Maria business license",
        "first day of the tenth month",
        null,
      ],
      [
        "Moorpark",
        "Ventura",
        "Obtain and renew a Moorpark business registration",
        "30 calendar days before",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Central Coast and Ventura city license renewal rules", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          if (city === "Morro Bay") {
            expect(item?.kind).toBe("prompt");
          } else {
            expect(item?.kind).not.toBe("prompt");
          }
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-89.test.ts
  {
    const cases = [
      [
        "Simi Valley",
        "Ventura",
        "Obtain and renew a Simi Valley business tax certificate",
        "renewal and tax are due April 30",
        "04-30",
      ],
      [
        "Camarillo",
        "Ventura",
        "Obtain and renew a Camarillo business tax certificate",
        "OpenGov system",
        null,
      ],
      [
        "Arroyo Grande",
        "San Luis Obispo",
        "Obtain and renew an Arroyo Grande business license",
        "inspection before opening",
        "01-01",
      ],
      [
        "Carpinteria",
        "Santa Barbara",
        "Obtain and renew a Carpinteria business license",
        "certificate of occupancy form",
        "06-30",
      ],
      [
        "Fillmore",
        "Ventura",
        "Obtain and renew a Fillmore business license",
        "before the city can issue",
        null,
      ],
      [
        "Grover Beach",
        "San Luis Obispo",
        "Obtain and renew a Grover Beach business tax certificate",
        "county health permit before",
        "01-01",
      ],
      [
        "Ojai",
        "Ventura",
        "Obtain and renew an Ojai business license",
        "both an issuance-anniversary renewal rule",
        null,
      ],
      [
        "Paso Robles",
        "San Luis Obispo",
        "Obtain and renew a Paso Robles business license",
        "renewal statement is due June 30",
        "06-30",
      ],
      [
        "Port Hueneme",
        "Ventura",
        "Obtain and renew a Port Hueneme business license",
        "renew no later than July 31",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Central Coast and Ventura business license routing and renewals", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
          });
          expect(item?.kind).not.toBe("prompt");
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          if (!date) {
            expect(item?.due).toBeUndefined();
          }
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );

      it("treats Santa Barbara County licenses as a conditional unincorporated-area check", () => {
        const profile: BusinessProfile = {
          state: "CA",
          city: "Santa Barbara",
          county: "Santa Barbara",
          entityType: "llc",
          naics: "541511",
        };
        const title = "Check whether Santa Barbara County requires a business license";
        const find = (p: BusinessProfile) =>
          evaluate(p, { asOf }).items.find((i) => i.ruleId === "local.seeded-county" && i.title === title);
        expect(find({ ...profile, inUnincorporatedArea: false })).toBeUndefined();
        const outside = { ...profile, inUnincorporatedArea: true };
        const check = find(outside);
        expect(check).toMatchObject({
          jurisdiction: "county",
          kind: "prompt",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(check?.description).toContain("the county must verify zoning first");
        expect(check?.due).toBeUndefined();
        expect(
          buildCalendar(outside, { from: "2027-01-01", to: "2027-12-31" }).events.some(
            (event) => event.title === title,
          ),
        ).toBe(false);
      });
    });
  }
}
