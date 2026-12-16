import { describe, expect, it } from "vitest";
import { buildCalendar, evaluate, localizeText, type BusinessProfile } from "../src";
import { es } from "../src/locales/es";

const asOf = "2026-12-13";
const cases = [
  ["Bell", "Los Angeles", "Obtain a Bell business tax certificate before starting"],
  ["Bell Gardens", "Los Angeles", "Obtain a Bell Gardens business license before operating"],
  ["Etna", "Siskiyou", "Pay the Etna business license tax before operating"],
  ["Claremont", "Los Angeles", "Apply for the initial Claremont business tax certificate"],
  ["El Segundo", "Los Angeles", "Apply for El Segundo business tax registration before operating"],
  ["Montague", "Siskiyou", "Obtain a Montague business license before operating"],
] as const;

describe("California licensing gaps (#269)", () => {
  it.each(cases)("shows initial licensing in %s without a fabricated deadline", (city, county, title) => {
    const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "541511" };
    const find = (profile: BusinessProfile) =>
      evaluate(profile, { asOf }).items.find((i) => i.title === title);
    const item = find(p);
    expect(item).toMatchObject({
      jurisdiction: "city",
      obligationType: "business_license",
      frequency: "once",
    });
    expect(find({ ...p, inUnincorporatedArea: true })).toBeUndefined();
    expect(localizeText(item?.description ?? "", es)).not.toBe(item?.description);
    expect(buildCalendar(p, { from: asOf, to: "2028-01-01" }).events.some((i) => i.title === title)).toBe(
      false,
    );
  });

  it("limits Tehama contractor licensing to construction profiles", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Tehama",
      county: "Tehama",
      entityType: "llc",
      naics: "238210",
    };
    const title = "Obtain a City of Tehama business license for contracting work";
    const find = (profile: BusinessProfile) =>
      evaluate(profile, { asOf }).items.find((i) => i.title === title);
    expect(find(p)).toBeDefined();
    expect(find({ ...p, naics: "541511" })).toBeUndefined();
  });

  it("does not show Laguna Woods fixed commercial registration for home businesses", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Laguna Woods",
      county: "Orange",
      entityType: "llc",
      homeBased: false,
    };
    const title = "Check fixed-location business registration in Laguna Woods";
    const find = (profile: BusinessProfile) =>
      evaluate(profile, { asOf }).items.find((i) => i.title === title);
    expect(find(p)).toBeDefined();
    expect(find({ ...p, homeBased: true })).toBeUndefined();
  });

  it.each([
    ["Mammoth Lakes", "Mono", "Contact Mono County for a fixed food facility health permit"],
    ["Loyalton", "Sierra", "Apply for or renew the Sierra County fixed food facility permit"],
  ] as const)("shows fixed food guidance in %s only for covered profiles", (city, county, title) => {
    const p: BusinessProfile = { state: "CA", city, county, entityType: "llc", naics: "722511" };
    const find = (profile: BusinessProfile) =>
      evaluate(profile, { asOf }).items.find((i) => i.title === title);
    expect(find(p)).toMatchObject({ jurisdiction: "county", obligationType: "food_permit" });
    expect(find({ ...p, naics: "541511" })).toBeUndefined();
    expect(find({ ...p, naics: "722330" })).toBeUndefined();
    expect(localizeText(find(p)?.description ?? "", es)).not.toBe(find(p)?.description);
  });
});

describe("California directory-backed gap coverage", () => {
  it("routes a covered Alpine County air source to the Great Basin district", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Markleeville",
      county: "Alpine",
      entityType: "llc",
      naics: "311",
    };
    const item = evaluate(p, { asOf }).items.find(
      (i) => i.title === "Check air permits for a stationary source in Alpine County",
    );
    expect(item).toMatchObject({ authority: "Great Basin Unified APCD", kind: "prompt" });
  });

  it("leaves the coverage of a city license open when its page does not state it", () => {
    const p: BusinessProfile = {
      state: "CA",
      city: "Calipatria",
      county: "Imperial",
      entityType: "llc",
    };
    const item = evaluate(p, { asOf }).items.find(
      (i) => i.title === "Contact Calipatria Finance about business licensing",
    );
    expect(item).toMatchObject({ kind: "prompt", verificationLevel: "page_only" });
    expect(item?.nextDue).toBeUndefined();
  });
});
