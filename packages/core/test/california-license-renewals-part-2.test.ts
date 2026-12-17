import { buildCalendar, evaluate, nextDueDate, type BusinessProfile } from "../src";
import { describe, expect, it } from "vitest";

{
  {
    const cases = [
      [
        "Santa Rosa",
        "Sonoma",
        "Obtain and renew a Santa Rosa business tax certificate",
        "end of February",
        "01-01",
      ],
      [
        "Laguna Beach",
        "Orange",
        "Obtain and renew a Laguna Beach business license",
        "last day of the month",
        "prompt",
      ],
      [
        "Placentia",
        "Orange",
        "Check Placentia’s business license expiration by tax category",
        "gross-receipts licenses",
        "prompt",
      ],
      ["Los Alamitos", "Orange", "Obtain and renew a Los Alamitos business license", "due August 1", "08-01"],
      [
        "Huntington Beach",
        "Orange",
        "Obtain and renew a Huntington Beach business license",
        "first day of the issue month",
        "prompt",
      ],
      [
        "Buena Park",
        "Orange",
        "Review applicable local licenses and permits in Buena Park",
        "same assigned quarter",
        "prompt",
      ],
      [
        "Napa",
        "Napa",
        "Check Napa’s business license tax schedule",
        "fixed-fee licenses are payable January 1",
        "prompt",
      ],
      [
        "Newport Beach",
        "Orange",
        "Obtain and renew a Newport Beach business license",
        "twelve months from the date of issuance",
        "anniversary",
      ],
      [
        "Petaluma",
        "Sonoma",
        "Review applicable local licenses and permits in Petaluma",
        "renewal payment is due March 1",
        "03-01",
      ],
      [
        "Westminster",
        "Orange",
        "Check the Westminster business license rules",
        "one year after the start date",
        "prompt",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city ordinary and classified renewal dates", () => {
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
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-08-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "01-01" || schedule === "08-01" || schedule === "03-01") {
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
  } // california-license-renewals-audit-73.test.ts
  {
    const cases = [
      ["Healdsburg", "Sonoma", "Obtain a Healdsburg business license or tax certificate", "July 1", "07-01"],
      ["Cotati", "Sonoma", "Obtain a Cotati business license or tax certificate", "January 1", "01-01"],
      ["Sonoma", "Sonoma", "Obtain a Sonoma business license or tax certificate", "January 1", "01-01"],
      ["Larkspur", "Marin", "Obtain and renew a Larkspur business license", "January 31", "01-31"],
      ["Corte Madera", "Marin", "Obtain and renew a Corte Madera business license", "January 1", "01-01"],
      ["Ross", "Marin", "Obtain a Ross business license or tax certificate", "calendar year", "01-01"],
      [
        "Sausalito",
        "Marin",
        "Obtain and renew a Sausalito business license",
        "postmarked by January 31",
        "01-01",
      ],
      ["Pittsburg", "Contra Costa", "Check the Pittsburg business license rules", "January 31", "01-01"],
      ["Galt", "Sacramento", "Check the Galt business license rules", "January 1", "01-01"],
      ["Sebastopol", "Sonoma", "Obtain and renew a Sebastopol business license", "30 days", "01-01"],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California municipal annual tax dates and renewal cutoffs", () => {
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
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-08-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        expect(dates).toEqual([`2027-${schedule}`]);
      });
    });
  } // california-license-renewals-audit-74.test.ts
  {
    const cases = [
      ["Brisbane", "San Mateo", "January 31", "01-31"],
      ["Colma", "San Mateo", "5 p.m. on January 31", "01-01"],
      ["El Cerrito", "Contra Costa", "July 31, 2026", "07-01"],
      ["Hercules", "Contra Costa", "may pay quarterly", "01-01"],
      ["San Carlos", "San Mateo", "anniversary of issuance", ""],
      ["San Juan Capistrano", "Orange", "payment by January 31", "01-01"],
      ["Millbrae", "San Mateo", "August 15", ""],
      ["Pinole", "Contra Costa", "Certificate of Compliance", ""],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile) =>
      evaluate(profile, { asOf }).items.find(
        (i) =>
          i.ruleId === "local.seeded-city" &&
          i.obligationType === "business_license" &&
          (i.provenance.checkedOn ?? "") >= asOf &&
          // El Cerrito also lists a first-time registration
          !i.description.includes("not the renewal form"),
      );
    describe("California city license payment deadlines", () => {
      it.each(cases)(
        "does not apply the %s renewal in an unincorporated area",
        (city, county, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile);
          expect(item?.description).toContain(detail);
          expect(lookup({ ...profile, inUnincorporatedArea: true })).toBeUndefined();
          const dates = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (event) => event.title === item?.title,
          );
          expect(dates.map((event) => event.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-75.test.ts
  {
    const cases = [
      [
        "Whittier",
        "Los Angeles",
        "Obtain a Whittier business license or tax certificate",
        "30 days after",
        "prompt",
      ],
      [
        "Montebello",
        "Los Angeles",
        "Obtain a Montebello business license or tax certificate",
        "anniversary",
        "anniversary",
      ],
      ["Bell", "Los Angeles", "Check the Bell business license rules", "60 days", "01-01"],
      ["Fairfax", "Marin", "Obtain and renew a Fairfax business license", "February 1", "01-01"],
      [
        "Adelanto",
        "San Bernardino",
        "Obtain a Adelanto business license or tax certificate",
        "30 days",
        "prompt",
      ],
      ["Tulare", "Tulare", "Obtain a Tulare business license or tax certificate", "July 1", "07-01"],
      ["Madera", "Madera", "Check the Madera business license rules", "invoice", "prompt"],
      ["Corcoran", "Kings", "Obtain a Corcoran business license", "January 1", "01-01"],
      ["Red Bluff", "Tehama", "Obtain a Red Bluff business license or tax certificate", "April 1", "01-01"],
      ["Santa Paula", "Ventura", "Obtain and renew a Santa Paula business license", "January 30", "01-01"],
    ] as const;
    const asOf = "2026-12-11";
    const getItem = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California annual local license schedules", () => {
      it.each(cases)("uses the separate city rule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
        const item = getItem(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(getItem({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-08-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        if (schedule === "prompt" || schedule === "anniversary") {
          expect(dates).toEqual([]);
        } else {
          expect(dates).toEqual([`2027-${schedule}`]);
        }
        if (schedule === "anniversary") {
          expect(item?.due).toBeDefined();
          if (item?.due) {
            expect(nextDueDate(item.due, { asOf, biennial: false, licenseIssuedOn: "2026-01-09" })).toBe(
              "2027-01-09",
            );
          }
        }
      });
    });
  } // california-license-renewals-audit-76.test.ts
  {
    const cases = [
      [
        "Lakewood",
        "Los Angeles",
        "Obtain a Lakewood business license or tax certificate",
        "June 30",
        "07-01",
      ],
      [
        "La Mirada",
        "Los Angeles",
        "Review applicable local licenses and permits in La Mirada",
        "calendar quarter",
        "prompt",
      ],
      [
        "Commerce",
        "Los Angeles",
        "Obtain a Commerce business license or tax certificate",
        "within 15 days",
        "01-01",
      ],
      [
        "Hawaiian Gardens",
        "Los Angeles",
        "Check the Hawaiian Gardens business license rules",
        "December 31",
        "01-01",
      ],
      [
        "Maywood",
        "Los Angeles",
        "Obtain a Maywood business license or tax certificate",
        "later quarters",
        "01-01",
      ],
      ["Marysville", "Yuba", "Obtain a Marysville business license", "less than two months", "07-01"],
      ["Mount Shasta", "Siskiyou", "Obtain a Mount Shasta business license", "before July 1", "06-30"],
      [
        "Palos Verdes Estates",
        "Los Angeles",
        "Obtain a Palos Verdes Estates business license",
        "January 31",
        "01-31",
      ],
      ["Yountville", "Napa", "Obtain a Yountville business license", "July 1", "07-01"],
      [
        "Pasadena",
        "Los Angeles",
        "Obtain and renew the Pasadena business license tax",
        "business classification",
        "prompt",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const getItem = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city-specific license tax timing", () => {
      it.each(cases)("uses the local schedule for %s", (city, county, title, detail, schedule) => {
        const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
        const item = getItem(profile, title);
        expect(item).toMatchObject({
          jurisdiction: "city",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(item?.description).toContain(detail);
        expect(getItem({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
        const dates = buildCalendar(profile, { from: "2026-12-20", to: "2027-08-31" })
          .events.filter((event) => event.title === title)
          .map((event) => event.date);
        expect(dates).toEqual(schedule === "prompt" ? [] : [`2027-${schedule}`]);
      });
    });
  } // california-license-renewals-audit-77.test.ts
  {
    const cases = [
      ["Delano", "Kern", "Obtain a Delano business license or tax certificate", "December 31", "01-01"],
      ["Arvin", "Kern", "Check the Arvin business license rules", "January 1", "01-01"],
      ["Tehachapi", "Kern", "Obtain and renew a Tehachapi business tax certificate", "June 30", "07-01"],
      [
        "Los Banos",
        "Merced",
        "Obtain a Los Banos business license or tax certificate",
        "last day of the month",
        "prompt",
      ],
      [
        "Selma",
        "Fresno",
        "Obtain a Selma business license or tax certificate",
        "anniversary of issuance",
        "prompt",
      ],
      ["Dos Palos", "Merced", "Obtain a Dos Palos business license or tax certificate", "January 1", "01-01"],
      ["Fowler", "Fresno", "Obtain a Fowler business license", "30 days", "01-01"],
      ["Reedley", "Fresno", "Obtain a Reedley business license or tax certificate", "June 30", "07-01"],
      ["Coalinga", "Fresno", "Obtain a Coalinga business license or tax certificate", "March 1", "03-01"],
      [
        "Sanger",
        "Fresno",
        "Obtain a Sanger business license or tax certificate",
        "anniversary of issuance",
        "prompt",
      ],
    ] as const;
    const asOf = "2026-12-11";
    const find = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Central Valley annual license payments and renewal terms", () => {
      it.each(cases)("shows the applicable city schedule in %s", (city, county, title, detail, schedule) => {
        const p: BusinessProfile = { city, county, state: "CA", entityType: "llc", naics: "541511" };
        expect(find(p, title)).toMatchObject({
          jurisdiction: "city",
          provenance: { checkedOn: expect.toSatisfy((on: string) => on >= asOf) },
        });
        expect(find(p, title)?.description).toContain(detail);
        expect(find({ ...p, inUnincorporatedArea: true }, title)).toBeUndefined();
        const days = buildCalendar(p, { from: "2026-12-20", to: "2027-08-31" })
          .events.filter((e) => e.title === title)
          .map((e) => e.date);
        expect(days).toEqual(schedule === "prompt" ? [] : [`2027-${schedule}`]);
      });
    });
  } // california-license-renewals-audit-78.test.ts
  {
    const cases = [
      [
        "South Lake Tahoe",
        "El Dorado",
        "Obtain a South Lake Tahoe business license",
        "prior 12 months",
        "07-01",
      ],
      [
        "California City",
        "Kern",
        "Obtain and renew a California City business license",
        "after July 31",
        "07-01",
      ],
      ["Susanville", "Lassen", "Obtain a Susanville business license", "may qualify for proration", "01-01"],
      [
        "Atwater",
        "Merced",
        "Obtain a Atwater business license or tax certificate",
        "proof of an active state contractor license",
        null,
      ],
      [
        "Dinuba",
        "Tulare",
        "Obtain a Dinuba business license or tax certificate",
        "fixed-location businesses instead pay",
        null,
      ],
      [
        "Dunsmuir",
        "Siskiyou",
        "Obtain a Dunsmuir business license or tax certificate",
        "end of June",
        "06-30",
      ],
      [
        "Firebaugh",
        "Fresno",
        "Obtain a Firebaugh business license or tax certificate",
        "prorated by quarter",
        null,
      ],
      [
        "King City",
        "Monterey",
        "Obtain a King City business license or tax certificate",
        "after 5 p.m. on January 31",
        "01-01",
      ],
      ["Kingsburg", "Fresno", "Check the Kingsburg business license rules", "$25 renewal charge", null],
      [
        "Orange Cove",
        "Fresno",
        "Obtain a Orange Cove business license or tax certificate",
        "certified statement",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California municipal payment and registration timing", () => {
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
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-79.test.ts
  {
    const cases = [
      [
        "Fort Bragg",
        "Mendocino",
        "Obtain a Fort Bragg business license or tax certificate",
        "February 28",
        "02-28",
      ],
      [
        "Lakeport",
        "Lake",
        "Obtain a Lakeport business license or tax certificate",
        "5 p.m. on July 31",
        "07-31",
      ],
      [
        "Point Arena",
        "Mendocino",
        "Obtain a Point Arena business license or tax certificate",
        "3 p.m. on January 31",
        "01-31",
      ],
      [
        "Fortuna",
        "Humboldt",
        "Obtain a Fortuna business license or tax certificate",
        "after 30 days",
        "07-01",
      ],
      [
        "Trinidad",
        "Humboldt",
        "Obtain a Trinidad business license or tax certificate",
        "signed or sworn renewal statement",
        "07-01",
      ],
      [
        "Weed",
        "Siskiyou",
        "Obtain a Weed business license or tax certificate",
        "delinquent 30 days",
        "02-01",
      ],
      [
        "Ukiah",
        "Mendocino",
        "Check the Ukiah business license rules",
        "Flat-rate licenses are paid at application",
        null,
      ],
      [
        "Blue Lake",
        "Humboldt",
        "Check the Blue Lake business license rules",
        "may qualify for proration",
        "01-01",
      ],
      [
        "Willows",
        "Glenn",
        "Obtain a Willows business license or tax certificate",
        "starting in March or later",
        "01-01",
      ],
      [
        "Portola",
        "Plumas",
        "Obtain a Portola business license or tax certificate",
        "businesses based elsewhere",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Northern California city license timing and scope", () => {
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
          expect(events.map((e) => e.date)).toEqual(date ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-80.test.ts
  {
    const cases = [
      [
        "Palm Desert",
        "Riverside",
        "Obtain a Palm Desert business license or tax certificate",
        "first day of the month after expiration",
        null,
      ],
      [
        "Cathedral City",
        "Riverside",
        "Obtain a Cathedral City business license or tax certificate",
        "assigned a different year",
        null,
      ],
      [
        "Palm Springs",
        "Riverside",
        "Check the Palm Springs business license rules",
        "anniversary of the business license tax receipt",
        "anniversary",
      ],
      [
        "Indian Wells",
        "Riverside",
        "Obtain a Indian Wells business license or tax certificate",
        "first business day of January",
        null,
      ],
      ["La Quinta", "Riverside", "Obtain a La Quinta business license", "Home Occupation Permit first", null],
      [
        "Rancho Mirage",
        "Riverside",
        "Obtain a Rancho Mirage business license or tax certificate",
        "assigned expiration and payment notice",
        null,
      ],
      [
        "Desert Hot Springs",
        "Riverside",
        "Obtain and renew a Desert Hot Springs business license",
        "first day of the month",
        null,
      ],
      [
        "Loma Linda",
        "San Bernardino",
        "Obtain a Loma Linda business license",
        "payable before January 1",
        "12-31",
      ],
      [
        "Big Bear Lake",
        "San Bernardino",
        "Obtain a Big Bear Lake business license or tax certificate",
        "the following Monday",
        null,
      ],
      [
        "Brawley",
        "Imperial",
        "Obtain a Brawley business license or tax certificate",
        "completed and signed Business License Information Update Form",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Southern California city license renewal timing and prerequisites", () => {
      it.each(cases)(
        "keeps the license in the applicable %s jurisdiction",
        (city, county, title, detail, date) => {
          const profile: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
          const item = lookup(profile, title);
          expect(item).toMatchObject({
            jurisdiction: "city",
            provenance: {
              checkedOn: expect.toSatisfy(
                (on: string) => on >= (city === "Indian Wells" ? "2026-12-16" : asOf),
              ),
            },
          });
          expect(item?.kind).not.toBe("prompt");
          expect(item?.description).toContain(detail);
          if (date === "anniversary") {
            const due = item?.due;
            if (!due) {
              throw new Error("missing renewal date rule");
            }
            expect(due).toMatchObject({ from: "license_issued" });
            expect(nextDueDate(due, { asOf, biennial: false, licenseIssuedOn: "2026-03-03" })).toBe(
              "2027-03-03",
            );
          }
          expect(lookup({ ...profile, inUnincorporatedArea: true }, title)).toBeUndefined();
          const events = buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.filter(
            (e) => e.title === title,
          );
          expect(events.map((e) => e.date)).toEqual(date && date !== "anniversary" ? [`2027-${date}`] : []);
        },
      );
    });
  } // california-license-renewals-audit-81.test.ts
  {
    const cases = [
      [
        "Yorba Linda",
        "Orange",
        "Obtain and renew a Yorba Linda business license",
        "penalty-free only before September 1",
        null,
      ],
      [
        "Clearlake",
        "Lake",
        "Obtain and renew a Clearlake business license",
        "no longer processes paper applications",
        "09-30",
      ],
      [
        "Eureka",
        "Humboldt",
        "Obtain and renew a Eureka business license",
        "signed under penalty of perjury",
        null,
      ],
      [
        "Rialto",
        "San Bernardino",
        "Obtain and renew a Rialto business license",
        "after the original payment date",
        null,
      ],
      [
        "Imperial",
        "Imperial",
        "Obtain an Imperial city business license",
        "notify the city in writing",
        null,
      ],
      [
        "Rio Vista",
        "Solano",
        "Obtain and renew a Rio Vista business license",
        "annual fire inspection fee",
        null,
      ],
      [
        "Winters",
        "Yolo",
        "Obtain and renew a Winters business license",
        "not on the anniversary day itself",
        null,
      ],
      [
        "Coachella",
        "Riverside",
        "Obtain and renew a Coachella business license",
        "annual license tax is due January 1",
        null,
      ],
      [
        "Orland",
        "Glenn",
        "Obtain and renew an Orland business license",
        "January 31 is the delinquency date",
        "01-01",
      ],
      [
        "Upland",
        "San Bernardino",
        "Obtain and renew an Upland business license tax certificate",
        "tax-exempt nonprofits must obtain a certificate",
        null,
      ],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("California city license renewal timing and prerequisites", () => {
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
  } // california-license-renewals-audit-82.test.ts
  {
    const cases = [
      ["Corning", "Tehama", "Obtain and renew a Corning business license", "July 1 through June 30", null],
      ["Gridley", "Butte", "Obtain and renew a Gridley business license", "due January 2", "01-02"],
      [
        "Colusa",
        "Colusa",
        "Obtain and renew a City of Colusa business license",
        "preceding calendar year's receipts",
        null,
      ],
      ["Willits", "Mendocino", "Obtain a Willits business license", "occupancy standards", null],
      ["Mendota", "Fresno", "Obtain and renew a Mendota business license", "written fire clearance", null],
      [
        "Yreka",
        "Siskiyou",
        "Obtain and renew a Yreka business license",
        "not received before April 1",
        "01-01",
      ],
      ["Rocklin", "Placer", "Obtain and renew a Rocklin business license", "up to 30 days before", null],
      [
        "Lincoln",
        "Placer",
        "Obtain and renew a Lincoln business license",
        "within 30 days of the license expiration date",
        null,
      ],
      ["Loomis", "Placer", "Obtain and renew a Loomis business license", "sworn statement", null],
      ["Wheatland", "Yuba", "Obtain and renew a Wheatland business license", "up to three years", null],
    ] as const;
    const asOf = "2026-12-11";
    const lookup = (profile: BusinessProfile, title: string) =>
      evaluate(profile, { asOf }).items.find((i) => i.ruleId === "local.seeded-city" && i.title === title);
    describe("Northern and Central California city license renewals", () => {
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
  }
}
