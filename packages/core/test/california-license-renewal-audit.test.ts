import { expect, it } from "vitest";
import { buildCalendar, evaluate, localize, nextDueDate, toICS, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const cases = [
  [
    "Antioch",
    "Contra Costa",
    "Renew Antioch business license",
    "first penalty band",
    "primer tramo",
    "www.antiochca.gov",
  ],
  [
    "Carlsbad",
    "San Diego",
    "Renew Carlsbad business license",
    "originally began operating",
    "empezó a operar",
    "ecode360.com",
  ],
  [
    "Fremont",
    "Alameda",
    "Renew Fremont business tax certificate",
    "quarterly renewals",
    "trimestrales",
    "www.fremont.gov",
  ],
  [
    "Hayward",
    "Alameda",
    "Renew a Hayward business license",
    "due January 1",
    "vence el 1 de enero",
    "hayward.hdlgov.com",
  ],
  [
    "Orange",
    "Orange",
    "Renew Orange business license",
    "out-of-city optional-tax license",
    "régimen tributario opcional",
    "ecode360.com",
  ],
  [
    "Stockton",
    "San Joaquin",
    "Renew Stockton business license",
    "first day of the month after",
    "primer día del mes siguiente",
    "ecode360.com",
  ],
  [
    "Vista",
    "San Diego",
    "Obtain and renew the Vista business license",
    "WDID, NEC or NONA",
    "WDID, NEC o NONA",
    "www.vista.gov",
  ],
] as const;

function profile(city: string, county: string): BusinessProfile {
  return {
    city,
    county,
    state: "CA",
    entityType: "llc",
    isFormed: true,
    formationDate: "2025-04-12",
    inUnincorporatedArea: false,
  };
}

const window = { from: "2027-01-01", to: "2027-12-31" };

it.each(cases)(
  "shows the verified rule in English and Spanish for %s",
  (city, county, title, english, spanish, source) => {
    const result = evaluate(profile(city, county), { asOf: "2026-12-31" });
    const item = result.items.find((x) => x.title === title);
    expect(item?.description).toContain(english);
    expect(localize(result, es).items.find((x) => x.id === item?.id)?.description).toContain(spanish);
    expect([item?.url].flat().some((url) => url && new URL(url).hostname === source)).toBe(true);
  },
);

it.each([
  ["Carlsbad", "San Diego", "Renew Carlsbad business license"],
  ["Fremont", "Alameda", "Renew Fremont business tax certificate"],
  ["Oceanside", "San Diego", "Obtain and renew an Oceanside business license"],
  ["Orange", "Orange", "Renew Orange business license"],
  ["Stockton", "San Joaquin", "Renew Stockton business license"],
] as const)("does not guess a concrete renewal date in %s", (city, county, title) => {
  const p = profile(city, county);
  const result = evaluate(p, { asOf: "2026-12-31" });
  const item = result.items.find((x) => x.title === title);
  expect(item?.due).toMatchObject({ type: "relative", from: "assigned" });
  const events = buildCalendar(p, window).events;
  expect(events.some((event) => event.title === title)).toBe(false);
  expect(toICS(events)).not.toContain(`SUMMARY:${title}`);
  if (city === "Oceanside") {
    expect(item?.deadline).toContain("the 20th of the month after");
    expect(localize(result, es).items.find((x) => x.id === item?.id)?.deadline).toContain("día 20");
  }
});

it("uses the last day of San Marcos’s issuance month and does not calendar an unknown date", () => {
  const p = profile("San Marcos", "San Diego");
  const title = "Obtain and renew the San Marcos business license";
  const result = evaluate(p, { asOf: "2027-02-01" });
  const item = result.items.find((x) => x.title === title);
  expect(item?.due).toMatchObject({ type: "relative", from: "license_issued", day: -1 });
  expect(
    nextDueDate(item!.due!, { asOf: "2027-02-01", biennial: false, licenseIssuedOn: "2026-02-11" }),
  ).toBe("2027-02-28");
  expect(
    nextDueDate(item!.due!, { asOf: "2028-02-01", biennial: false, licenseIssuedOn: "2026-02-11" }),
  ).toBe("2028-02-29");
  expect(item?.cost.note).toContain("tax is separate");
  expect(localize(result, es).items.find((x) => x.id === item?.id)?.cost.note).toContain(
    "impuesto de licencia es independiente",
  );
  expect(buildCalendar(p, window).events.some((event) => event.title === title)).toBe(false);
});

it("calendars Hayward’s ongoing renewal on January 1, not the delinquency date", () => {
  const p = profile("Hayward", "Alameda");
  const title = "Renew a Hayward business license";
  const item = evaluate(p, { asOf: "2026-12-31" }).items.find((x) => x.title === title);
  expect(item?.nextDue).toBe("2027-01-01");
  const events = buildCalendar(p, window).events;
  expect(events.filter((event) => event.title === title)).toHaveLength(1);
  expect(toICS(events)).toContain("SUMMARY:Renew a Hayward business license");
});
