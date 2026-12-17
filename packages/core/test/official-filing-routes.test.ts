import { expect, it } from "vitest";
import { buildCalendar, evaluate, type BusinessProfile } from "../src";

const routes = {
  Acadia: "https://www.acadiaassessor.org/forms/",
  Ascension: "https://www.ascensionassessor.com/resources/forms/",
  Bossier: "https://bossierparishassessor.org/resources/forms/",
  "De Soto": "https://www.desotoassessor.org/Forms.aspx",
  Iberia: "https://www.iberiaassessor.org/Content/Forms/iberia/LAT05.pdf",
  Livingston: "https://www.livingstonassessor.com/forms",
  "St. Charles": "https://stcharlesassessor.com/lat5-reporting/",
  "St. John the Baptist": "https://stjohnassessor.org/resources/links/",
  Washington: "https://washingtonparishassessor.org/forms",
};

const cities: Record<string, string> = {
  Acadia: "Crowley",
  Ascension: "Gonzales",
  Bossier: "Bossier City",
  "De Soto": "Mansfield",
  Iberia: "New Iberia",
  Livingston: "Livingston",
  "St. Charles": "Hahnville",
  "St. John the Baptist": "LaPlace",
  Washington: "Franklinton",
};

it.each(Object.entries(routes))("links %s to its assessor's LAT 5 filing route", (county, url) => {
  const profile: BusinessProfile = { entityType: "llc", state: "LA", county, city: cities[county] };
  const result = evaluate(profile, { asOf: "2026-12-17" });
  const filing = result.items.find((item) => item.formId === "LAT 5" && item.jurisdiction === "county");
  expect(filing?.url?.[0]).toBe(url);
  expect(filing?.deadline).toBe("April 1 or 45 days after receipt, whichever is later");
  expect(filing?.nextDue).toBeUndefined();
  expect(
    buildCalendar(profile, { from: "2027-01-01", to: "2027-12-31" }).events.some((event) =>
      event.title.includes("business personal property return"),
    ),
  ).toBe(false);
});

it("links the City of Alturas license application before the municipal code", () => {
  const result = evaluate(
    { entityType: "llc", state: "CA", county: "Modoc", city: "Alturas" },
    { asOf: "2026-12-17" },
  );
  const license = result.items.find((item) => item.title === "Obtain an Alturas business license");
  expect(license?.url?.[0]).toBe(
    "https://www.cityofalturas.us/Documents/How%20Do%20I/Business%20Lic.%20Application.pdf",
  );
  expect(license?.url).toContain("https://library.municode.com/ca/alturas/codes/code_of_ordinances");
});
