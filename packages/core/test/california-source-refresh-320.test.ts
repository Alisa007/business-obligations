import { expect, it } from "vitest";
import { evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";
const cases = [
  [
    "Burbank",
    "Los Angeles",
    "Use Burbank’s new portal for business tax and license renewals",
    "https://burbank.hdlgov.com/",
  ],
  ["Ojai", "Ventura", "Obtain and renew an Ojai business license", "https://ojai.hdlgov.com/Home/Home/"],
  [
    "Cerritos",
    "Los Angeles",
    "Check the Cerritos business license rules",
    "https://businesslicense.cerritos.gov/",
  ],
  [
    "Cupertino",
    "Santa Clara",
    "Obtain a Cupertino business license or tax certificate",
    "https://cupertino.hdlgov.com/Apply/GettingStarted/BusinessLicense",
  ],
  [
    "Santa Ana",
    "Orange",
    "Obtain and renew a Santa Ana business license",
    "https://santa-ana.gov/business-licenses/",
  ],
  ["Irvine", "Orange", "Renew Irvine business license", "https://prism.cityofirvine.gov/s/"],
  [
    "Irvine",
    "Orange",
    "Renew Irvine business license",
    "https://www.cityofirvine.gov/formdirectory/community-development/business-license-change-form",
  ],
  [
    "Seaside",
    "Monterey",
    "Obtain and renew a Seaside business license",
    "https://seaside.hdlgov.com/Home/Home/BusinessLicense",
  ],
] as const;
const read = (p: BusinessProfile, title: string) =>
  evaluate({ ...p, isFormed: true }, { asOf: "2026-12-16" }).items.find((x) => x.title === title);

it.each(cases)("links %s’s business license to %s’s current source", (city, county, title, url) => {
  expect(read({ state: "CA", city, county, entityType: "llc" }, title)?.url).toContain(url);
});

it("replaces the retired Assessor PDF with San Francisco’s filing page", () => {
  const p: BusinessProfile = {
    state: "CA",
    city: "San Francisco",
    county: "San Francisco",
    entityType: "llc",
    activities: ["short-term-rental"],
  };
  const item = read(p, "Check San Francisco Form 571-STR for rental furnishings");
  expect(item?.url).toContain("https://www.sf.gov/file-your-business-property-statement");
  expect(item?.url).not.toContain(
    "https://www.sfassessor.org/sites/default/files/notice/FAQ%20for%20STR_0.pdf",
  );
});
it("links Shasta’s unincorporated home occupations to the county permit portal", () => {
  const p: BusinessProfile = {
    state: "CA",
    city: "Redding",
    county: "Shasta",
    entityType: "llc",
    homeBased: true,
    inUnincorporatedArea: true,
  };
  const item = read(p, "Check the Shasta County home occupation permit route");
  expect(item?.url).toContain("https://permits.shastacounty.gov/etrakit/");
  expect(
    read({ ...p, inUnincorporatedArea: false }, "Check the Shasta County home occupation permit route"),
  ).toBeUndefined();
});
it("translates Seaside’s payment rule without inventing a fixed calendar date", () => {
  const item = read(
    { state: "CA", city: "Seaside", county: "Monterey", entityType: "llc" },
    "Obtain and renew a Seaside business license",
  );
  expect(item?.description).toContain("whichever is later");
  expect(localizeText(item?.description ?? "", es)).toContain("lo que ocurra más tarde");
  expect(item?.nextDue).toBeUndefined();
});
